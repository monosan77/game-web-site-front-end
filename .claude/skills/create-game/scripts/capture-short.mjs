// X・YouTube ショート用の紹介動画（縦長 1080×1920・MP4）を撮る。使い方は references/preview.md「7. 紹介動画」。
//
//   node .claude/skills/create-game/scripts/capture-short.mjs <シナリオ.mjs> <出力.mp4>
//
// シナリオ（.claude/skills/create-game/shorts/<slug>.mjs）は、ゲームを自動で遊ばせる手順を書いた ES モジュール。
// スマホの大きさ（360×640）の画面を3倍の解像度で録画し、上下に文字の帯を重ね、最後にサイト名の画面を出す。
// 何回か撮って（シナリオの takes）、play が返した点数がいちばん高い回を MP4 にする。
// 音は、オリジナルの BGM（short-bgm.mjs）を入れる。曲調はシナリオの bgm.style、メロディは slug から作る。
// play に渡す mark("big" | "small") を見どころで呼ぶと、その瞬間に音を重ねる。最後の画面が始まるところで曲をおさめる。
//
// 開発サーバー（npm run dev）を相手にする。シナリオの patches（撮影のときだけゲームの状態を外から読むためのコード）を
// 書き換えてから撮り、終わったら元に戻す。書き換えをすぐ反映させるため、ビルドしたものではなく開発サーバーを使う。
import { execFileSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import { makeBgm } from "./short-bgm.mjs";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
// patches を当てる front-end（既定は、このスクリプトがあるリポジトリ）
const FRONTEND_DIR = process.env.FRONTEND_DIR ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const FPS = 30;
const VIEWPORT = { width: 360, height: 640 };
const SCALE = 3;
const END_SECONDS = 3.5;
// 音量（YouTube の基準の -14 LUFS より小さめ。-14 では大きいと言われた）
const LOUDNESS = -17;

const [scenarioPath, outPath] = process.argv.slice(2);
if (!scenarioPath || !outPath) {
  console.error("使い方: node capture-short.mjs <シナリオ.mjs> <出力.mp4>");
  process.exit(1);
}
const scenario = await import(pathToFileURL(path.resolve(scenarioPath)).href);
const takes = scenario.takes ?? 1;
const playSeconds = scenario.playSeconds ?? 20;

// H.264 の MP4 を作れる ffmpeg（Playwright に付いている ffmpeg は作れない）。初めて使うときに取ってくる
function ffmpegPath() {
  const dir = path.join(os.homedir(), ".cache/pikopla-ffmpeg");
  const bin = path.join(dir, "node_modules/ffmpeg-static/ffmpeg");
  if (!existsSync(bin)) {
    console.log("ffmpeg を用意しています…");
    execFileSync("npm", ["install", "--silent", "--no-audit", "--no-fund", "--prefix", dir, "ffmpeg-static@5"], {
      stdio: "inherit",
    });
  }
  return bin;
}

// 上下の帯と、最後の画面
const OVERLAY_CSS = `
  nextjs-portal { display: none !important; }
  #short-top, #short-bottom, #short-end { position: fixed; left: 0; right: 0; z-index: 99999; display: flex;
    flex-direction: column; align-items: center; justify-content: center; font-family: system-ui, sans-serif;
    pointer-events: none; }
  #short-top { top: 0; height: 64px; background: linear-gradient(90deg, #1e1b4b, #312e81); color: #fff; }
  #short-top .sub { font-size: 11px; font-weight: 700; color: #fcd34d; letter-spacing: 0.08em; }
  #short-top .main { font-size: 24px; font-weight: 900; letter-spacing: 0.04em; }
  #short-bottom { bottom: 0; height: 92px; background: linear-gradient(90deg, #1e1b4b, #312e81); color: #fff; gap: 2px; }
  #short-bottom .sub { font-size: 13px; font-weight: 700; color: #c7d2fe; }
  #short-bottom .main { font-size: 26px; font-weight: 900; letter-spacing: 0.02em; }
  #short-end { inset: 0; background: radial-gradient(circle at 50% 40%, #4338ca, #1e1b4b 70%); color: #fff; gap: 14px;
    opacity: 0; transition: opacity 0.4s; text-align: center; }
  #short-end.show { opacity: 1; }
  #short-end .game { font-size: 30px; font-weight: 900; }
  #short-end .note { font-size: 15px; font-weight: 700; color: #fcd34d; }
  #short-end .site { font-size: 40px; font-weight: 900; margin-top: 10px; }
  #short-end .url { font-size: 22px; font-weight: 800; color: #c7d2fe; }
  #short-end .search { margin-top: 18px; font-size: 16px; font-weight: 800; background: #fff; color: #1e1b4b;
    padding: 10px 18px; border-radius: 999px; }
`;
function overlayHtml({ title, catchCopy }) {
  return `
    <div id="short-top"><div class="sub">${catchCopy}</div><div class="main">${title}</div></div>
    <div id="short-bottom"><div class="sub">無料・登録なし／スマホでもPCでも</div><div class="main">ピコプラ pikopla.com</div></div>
    <div id="short-end">
      <div class="game">${title}</div>
      <div class="note">無料・登録なしでブラウザですぐ遊べる</div>
      <div class="site">ピコプラ</div>
      <div class="url">pikopla.com</div>
      <div class="search">「ピコプラ」で検索</div>
    </div>
  `;
}

// 撮影のときだけのコードを当てる。戻すための元の中身を返す
async function applyPatches(patches = []) {
  const originals = [];
  for (const { file, find, replace } of patches) {
    const full = path.join(FRONTEND_DIR, file);
    const text = await readFile(full, "utf8");
    if (!text.includes(find)) throw new Error(`${file} に当てる場所が見つからない: ${find.slice(0, 60)}`);
    if (!originals.some((o) => o.full === full)) originals.push({ full, text });
    await writeFile(full, text.replace(find, replace));
  }
  return originals;
}

async function restore(originals) {
  for (const { full, text } of originals) await writeFile(full, text);
}

// 1回撮る。画面の画像（JPEG）を時間どおりの枚数だけためて返す（録画中に動画にすると重く、ゲームの動きが遅れるため）
async function recordTake(browser) {
  const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: SCALE });
  await page.goto(`${BASE_URL}/play/${scenario.slug}`);
  // 開発サーバーは通信が止まらないので、読み込みが終わってから少し待つ
  await page.waitForLoadState("load");
  await page.waitForTimeout(2000);
  // シナリオの css は、縦長の画面で盤面を大きく見せるためなど、撮影のときだけの見た目の調整
  await page.addStyleTag({ content: OVERLAY_CSS + (scenario.css ?? "") });
  await page.evaluate((html) => document.body.insertAdjacentHTML("beforeend", html), overlayHtml(scenario));
  await scenario.prepare?.(page);
  // 自動操作がうまく動かないときの確認用: SHORT_DEBUG=<画像のパス> で、準備が終わったときの画面を保存する
  if (process.env.SHORT_DEBUG) await page.screenshot({ path: process.env.SHORT_DEBUG, scale: "css" });

  const frames = [];
  const cdp = await page.context().newCDPSession(page);
  let latest = null;
  cdp.on("Page.screencastFrame", async ({ data, sessionId }) => {
    latest = Buffer.from(data, "base64");
    await cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: 1080, maxHeight: 1920 });
  const startedAt = Date.now();
  const timer = setInterval(() => {
    const due = Math.floor(((Date.now() - startedAt) / 1000) * FPS);
    while (latest && frames.length < due) frames.push(latest);
  }, 1000 / FPS / 2);

  // 見どころの瞬間（録画の何秒目か）。判定は出来事より少し遅れるので、0.1 秒前に寄せる
  const accents = [];
  const mark = (kind = "big") => accents.push({ at: Math.max(0, (Date.now() - startedAt) / 1000 - 0.1), kind });
  const result = (await scenario.play(page, { until: Date.now() + playSeconds * 1000, mark })) ?? {};
  const endFrame = frames.length;
  await page.evaluate(() => document.getElementById("short-end").classList.add("show"));
  await page.waitForTimeout(END_SECONDS * 1000);
  clearInterval(timer);
  await cdp.send("Page.stopScreencast");
  await page.close();
  // 待つ間にページが重くなると、最後の画面が長く撮れることがある。最後の画面は END_SECONDS で切る
  frames.length = Math.min(frames.length, endFrame + Math.round(END_SECONDS * FPS));
  return { frames, endAt: endFrame / FPS, accents, score: result.score ?? 0, note: result.note ?? "" };
}

// 録画の画像と BGM を MP4 にする。endAt は最後の画面が始まる秒、accents は見どころの瞬間
async function encode({ frames, endAt, accents }, out) {
  const total = frames.length / FPS;
  const wavPath = `${out}.bgm.wav`;
  await writeFile(wavPath, makeBgm({ total, end: endAt, style: scenario.bgm?.style, seed: scenario.slug, accents }));
  const ffmpeg = spawn(ffmpegPath(), [
    "-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "pipe:0",
    "-i", wavPath, "-map", "0:v", "-map", "1:a",
    "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-pix_fmt", "yuv420p",
    "-af", `loudnorm=I=${LOUDNESS}:TP=-2:LRA=11`, "-c:a", "aac", "-b:a", "192k", "-ar", "44100",
    "-shortest", "-movflags", "+faststart", out,
  ], { stdio: ["pipe", "ignore", "inherit"] });
  for (const frame of frames) {
    if (!ffmpeg.stdin.write(frame)) await new Promise((resolve) => ffmpeg.stdin.once("drain", resolve));
  }
  ffmpeg.stdin.end();
  const code = await new Promise((resolve) => ffmpeg.on("close", resolve));
  await rm(wavPath, { force: true });
  if (code !== 0) throw new Error(`ffmpeg が失敗した（${code}）`);
}

const originals = await applyPatches(scenario.patches);
// 途中で止めても、撮影用のコードが残らないようにする
process.on("SIGINT", async () => {
  await restore(originals);
  process.exit(130);
});
let best = null;
try {
  // 3倍の解像度で録画するには、Chrome をこの設定で起動する必要がある
  const browser = await chromium.launch({ args: [`--force-device-scale-factor=${SCALE}`] });
  // 書き換えたら、先に一度開いて組み直しを済ませる。済ませないと、撮っている途中でページが読み込み直されて最初に戻る
  if (originals.length > 0) {
    const warmup = await browser.newPage();
    await warmup.goto(`${BASE_URL}/play/${scenario.slug}`);
    await warmup.waitForTimeout(8000);
    await warmup.close();
  }
  for (let i = 0; i < takes; i++) {
    const take = await recordTake(browser);
    console.log(`${i + 1} 回目: 点数 ${take.score}${take.note ? `（${take.note}）` : ""}、${(take.frames.length / FPS).toFixed(1)} 秒、見どころの音 ${take.accents.length} 回`);
    if (!best || take.score > best.score) best = take;
  }
  await browser.close();
} finally {
  await restore(originals);
}

await mkdir(path.dirname(path.resolve(outPath)), { recursive: true });
await encode(best, outPath);
console.log(`${outPath} を作りました（点数 ${best.score}、${(best.frames.length / FPS).toFixed(1)} 秒）`);
