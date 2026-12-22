// X・YouTube ショート用の紹介動画（縦長 1080×1920・MP4）を撮る。使い方は references/preview.md「7. 紹介動画」。
//
//   node .claude/skills/create-game/scripts/capture-short.mjs <シナリオ.mjs> <出力.mp4>
//
// シナリオ（.claude/skills/create-game/shorts/<slug>.mjs）は、ゲームを自動で遊ばせる手順を書いた ES モジュール。
// スマホの大きさ（360×640。シナリオの viewport で変えられる）の画面を、横 1080 になる倍率で録画する。何回か撮って（シナリオの takes）、play が返した点数が
// いちばん高い回を使い、1回の撮影から2本を書き出す（帯や最後の画面は、録画のあとで重ねる）:
//   - <出力.mp4>（X 用）: 上下に文字の帯、最後にサイト名の画面を 3.5 秒
//   - <出力>-shorts.mp4（YouTube ショート用）: ショートは画面の下の約3割にタイトルやボタンが重なるので、下に帯を置かない。
//     最初の 1.6 秒に大きな一言（キャッチコピー）を出して流し見の指を止め、最後の画面は 1.5 秒にして、繰り返し見られやすくする
// 音は、オリジナルの BGM（short-bgm.mjs）を入れる。曲調はシナリオの bgm.style、メロディは slug から作る。
// play に渡す mark("big" | "small") を見どころで呼ぶと、その瞬間に音を重ねる。最後の画面が始まるところで曲をおさめる。
//
// 開発サーバー（npm run dev）を相手にする。シナリオの patches（撮影のときだけゲームの状態を外から読むためのコード）を
// 書き換えてから撮り、終わったら元に戻す。書き換えをすぐ反映させるため、ビルドしたものではなく開発サーバーを使う。
import { execFileSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import { makeBgm } from "./short-bgm.mjs";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
// patches を当てる front-end（既定は、このスクリプトがあるリポジトリ）
const FRONTEND_DIR = process.env.FRONTEND_DIR ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const FPS = 30;
// 帯・一言・最後の画面は、この大きさで組む（録画の画面が大きいときは拡大して重ねる）
const OVERLAY = { width: 360, height: 640 };
// 書き出す2本。end は最後の画面の秒数
const VERSIONS = [
  { suffix: "", end: 3.5, bands: "x", hook: false },
  { suffix: "-shorts", end: 1.5, bands: "shorts", hook: true },
];
// 最後の画面に切り替わるときの重なり（秒）
const FADE = 0.4;
// 音量（YouTube の基準の -14 LUFS より小さめ。-14 では大きいと言われた）
const LOUDNESS = -17;

const [scenarioPath, outPath] = process.argv.slice(2);
if (!scenarioPath || !outPath) {
  console.error("使い方: node capture-short.mjs <シナリオ.mjs> <出力.mp4>");
  process.exit(1);
}
const scenario = await import(pathToFileURL(path.resolve(scenarioPath)).href);
// 自動操作には運が入る。良い回が撮れないときは SHORT_TAKES=<回数> で増やす
const takes = Number(process.env.SHORT_TAKES ?? scenario.takes ?? 1);
const playSeconds = scenario.playSeconds ?? 20;
// 録画する画面の大きさ（9:16）と開くページ。PC 向けのゲームは、広い画面（540×960 など）で撮る
const VIEWPORT = scenario.viewport ?? OVERLAY;
const SCALE = 1080 / VIEWPORT.width;
const PAGE_PATH = scenario.path ?? `/play/${scenario.slug}`;
// 帯と最後の画面に出す、遊べる場所の言い方（PC 向けのゲームは「PCのブラウザで」など）
const PLATFORM = scenario.platform ?? "スマホでもPCでも";
const END_NOTE = scenario.endNote ?? "無料・登録なしでブラウザですぐ遊べる";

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

// 録画のあとで重ねる、帯・一言・最後の画面（1080×1920 の画像）
const BASE_CSS = `
  * { box-sizing: border-box; margin: 0; }
  body { width: 360px; height: 640px; overflow: hidden; font-family: system-ui, sans-serif; background: transparent; }
  .band { position: absolute; left: 0; right: 0; display: flex; flex-direction: column; align-items: center;
    justify-content: center; color: #fff; background: linear-gradient(90deg, #1e1b4b, #312e81); }
  .top { top: 0; height: 64px; }
  .top .sub { font-size: 11px; font-weight: 700; color: #fcd34d; letter-spacing: 0.08em; }
  .top .main { font-size: 24px; font-weight: 900; letter-spacing: 0.04em; }
  .bottom { bottom: 0; height: 92px; gap: 2px; }
  .bottom .sub { font-size: 13px; font-weight: 700; color: #c7d2fe; }
  .bottom .main { font-size: 26px; font-weight: 900; letter-spacing: 0.02em; }
  .hook { position: absolute; left: 12px; right: 12px; top: 250px; display: flex; justify-content: center; }
  .hook span { background: rgba(30, 27, 75, 0.9); color: #fff; font-size: 30px; font-weight: 900; line-height: 1.3; white-space: nowrap;
    text-align: center; padding: 12px 18px; border-radius: 18px; border: 3px solid #fcd34d; }
  .cap { position: absolute; left: 10px; right: 10px; display: flex; justify-content: center; }
  .cap span { background: rgba(10, 8, 20, 0.78); color: #fff; font-size: 22px; font-weight: 900; line-height: 1.35;
    white-space: nowrap; text-align: center; padding: 8px 16px; border-radius: 12px; border: 2px solid rgba(252, 211, 77, 0.7); }
  .end { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 14px; text-align: center; color: #fff; background: radial-gradient(circle at 50% 40%, #4338ca, #1e1b4b 70%); }
  .end .game { font-size: 30px; font-weight: 900; }
  .end .note { font-size: 15px; font-weight: 700; color: #fcd34d; }
  .end .site { font-size: 40px; font-weight: 900; margin-top: 10px; }
  .end .url { font-size: 22px; font-weight: 800; color: #c7d2fe; }
  .end .search { margin-top: 18px; font-size: 16px; font-weight: 800; background: #fff; color: #1e1b4b;
    padding: 10px 18px; border-radius: 999px; }
`;
function overlayPages({ title, catchCopy, hook }, captions) {
  const top = scenario.captionTop ?? 84;
  return {
    x: `<div class="band top"><div class="sub">${catchCopy}</div><div class="main">${title}</div></div>
      <div class="band bottom"><div class="sub">無料・登録なし／${PLATFORM}</div><div class="main">ピコプラ pikopla.com</div></div>`,
    shorts: `<div class="band top"><div class="sub">無料・登録なし｜ピコプラ pikopla.com</div><div class="main">${title}</div></div>`,
    hook: `<div class="hook"><span>${hook ?? catchCopy}</span></div>`,
    end: `<div class="end"><div class="game">${title}</div><div class="note">${END_NOTE}</div>
      <div class="site">ピコプラ</div><div class="url">pikopla.com</div><div class="search">「ピコプラ」で検索</div></div>`,
    // 場面ごとの字幕（play の caption で出したもの）
    ...Object.fromEntries(captions.map((c, i) => [`cap${i}`, `<div class="cap" style="top:${top}px"><span>${c.text}</span></div>`])),
  };
}

async function renderOverlays(browser, dir, captions) {
  const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: SCALE });
  // 帯などは 360×640 で組み、録画の画面の大きさまで拡大する
  const zoom = VIEWPORT.width / OVERLAY.width;
  const files = {};
  for (const [name, html] of Object.entries(overlayPages(scenario, captions))) {
    await page.setContent(`<style>${BASE_CSS} html { zoom: ${zoom}; }</style>${html}`);
    // 一言と字幕は1行に収める（長いときは字を小さくする）
    await page.evaluate((zoom) => {
      for (const [sel, max] of [[".hook span", 30], [".cap span", 22]]) {
        const span = document.querySelector(sel);
        for (let size = max; span && size > 14 && span.getBoundingClientRect().width / zoom > 336; size--) span.style.fontSize = `${size}px`;
      }
    }, zoom);
    files[name] = path.join(dir, `${name}.png`);
    await page.screenshot({ path: files[name], omitBackground: name !== "end" });
  }
  await page.close();
  return files;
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
  await page.goto(`${BASE_URL}${PAGE_PATH}`);
  // 開発サーバーは通信が止まらないので、読み込みが終わってから少し待つ
  await page.waitForLoadState("load");
  await page.waitForTimeout(2000);
  // シナリオの css は、縦長の画面で盤面を大きく見せるためなど、撮影のときだけの見た目の調整
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" + (scenario.css ?? "") });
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
  // 場面の切り替え（cut）の間は録画を止める。止めていた時間は、録画の秒に数えない
  let pausedMs = 0;
  let pausedAt = null;
  const elapsed = () => ((pausedAt ?? Date.now()) - startedAt - pausedMs) / 1000;
  const timer = setInterval(() => {
    const due = Math.floor(elapsed() * FPS);
    while (latest && frames.length < due) frames.push(latest);
  }, 1000 / FPS / 2);

  // 見どころの瞬間（録画の何秒目か）。判定は出来事より少し遅れるので、0.1 秒前に寄せる
  const accents = [];
  const mark = (kind = "big") => accents.push({ at: Math.max(0, elapsed() - 0.1), kind });
  // 字幕: 今から sec 秒、画面の上のほうに一言を出す（録画のあとで重ねる）
  const captions = [];
  const caption = (text, sec = 2.4) => {
    // 前の字幕がまだ出ていたら、そこで消す（重ならないように）
    const prev = captions.at(-1);
    if (prev && prev.at + prev.dur > elapsed()) prev.dur = Math.max(0.4, elapsed() - prev.at);
    captions.push({ text, at: elapsed(), dur: sec });
  };
  // 場面を切り替える: 暗転して録画を止め、setup（次の場面の用意）を済ませてから、録画を再開して明ける
  const curtain = (opacity, sec) =>
    page.evaluate(
      ([opacity, sec]) => {
        let c = document.getElementById("__short_curtain");
        if (!c) {
          c = document.createElement("div");
          c.id = "__short_curtain";
          c.style.cssText = "position:fixed;inset:0;background:#000;z-index:2147483647;pointer-events:none;opacity:0";
          document.body.appendChild(c);
          c.getBoundingClientRect();
        }
        c.style.transition = `opacity ${sec}s`;
        c.style.opacity = String(opacity);
      },
      [opacity, sec],
    );
  const cut = async (setup, { fade = 0.3 } = {}) => {
    await curtain(1, fade);
    await page.waitForTimeout(fade * 1000 + 60);
    pausedAt = Date.now();
    await setup?.();
    // setup でページを開き直したときは幕もなくなっているので、張り直してから明ける
    await curtain(1, 0);
    await page.waitForTimeout(150);
    pausedMs += Date.now() - pausedAt;
    pausedAt = null;
    await curtain(0, fade);
  };
  const result =
    (await scenario.play(page, { until: Date.now() + playSeconds * 1000, mark, caption, cut, elapsed })) ?? {};
  const played = frames.length;
  clearInterval(timer);
  await cdp.send("Page.stopScreencast");
  await page.close();
  frames.length = played;
  return { frames, accents, captions, score: result.score ?? 0, note: result.note ?? "" };
}

// 録画の画像を、いったん画質の高い動画にする（2本を書き出す元）
async function encodeRaw(frames, out) {
  const ffmpeg = spawn(ffmpegPath(), [
    "-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "pipe:0",
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "12", "-pix_fmt", "yuv420p", out,
  ], { stdio: ["pipe", "ignore", "inherit"] });
  for (const frame of frames) {
    if (!ffmpeg.stdin.write(frame)) await new Promise((resolve) => ffmpeg.stdin.once("drain", resolve));
  }
  ffmpeg.stdin.end();
  const code = await new Promise((resolve) => ffmpeg.on("close", resolve));
  if (code !== 0) throw new Error(`ffmpeg が失敗した（${code}）`);
}

// 1本書き出す: 録画に帯（ショートは最初の一言も）を重ね、最後の画面へ切り替え、BGM を入れる
function encodeVersion({ raw, played, accents, captions, overlays, version, dir, out }) {
  const total = played + version.end;
  const endAt = played - FADE;
  const wav = path.join(dir, `bgm${version.suffix}.wav`);
  return writeFile(wav, makeBgm({ total, end: endAt, style: scenario.bgm?.style, seed: scenario.bgm?.seed ?? scenario.slug, accents })).then(() => {
    const inputs = ["-i", raw, "-loop", "1", "-i", overlays[version.bands], "-loop", "1", "-t", String(version.end + FADE), "-i", overlays.end];
    let filter = "[0:v][1:v]overlay=0:0:shortest=1[g0];";
    let video = "g0";
    if (version.hook) {
      inputs.push("-loop", "1", "-t", "1.8", "-i", overlays.hook);
      filter += "[3:v]format=rgba,fade=t=in:st=0:d=0.15:alpha=1,fade=t=out:st=1.4:d=0.35:alpha=1[h];[g0][h]overlay=0:0:eof_action=pass[g1];";
      video = "g1";
    }
    // 字幕: 出す秒にずらして重ね、少しずつ現れて消える
    captions.forEach((c, i) => {
      const n = inputs.filter((x) => x === "-i").length;
      inputs.push("-loop", "1", "-t", String(c.dur), "-i", overlays[`cap${i}`]);
      filter +=
        `[${n}:v]format=rgba,fade=t=in:st=0:d=0.2:alpha=1,fade=t=out:st=${Math.max(0, c.dur - 0.3)}:d=0.3:alpha=1,` +
        `setpts=PTS+${c.at.toFixed(3)}/TB[c${i}];[${video}][c${i}]overlay=0:0:eof_action=pass[k${i}];`;
      video = `k${i}`;
    });
    const audio = inputs.filter((x) => x === "-i").length;
    inputs.push("-i", wav);
    filter +=
      `[${video}]fps=${FPS},format=yuv420p,setsar=1[gv];[2:v]fps=${FPS},format=yuv420p,setsar=1[ev];` +
      `[gv][ev]xfade=transition=fade:duration=${FADE}:offset=${(played - FADE).toFixed(3)}[v]`;
    const args = [
      "-y", "-loglevel", "error", ...inputs, "-filter_complex", filter, "-map", "[v]", "-map", `${audio}:a`,
      "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-pix_fmt", "yuv420p",
      "-af", `loudnorm=I=${LOUDNESS}:TP=-2:LRA=11`, "-c:a", "aac", "-b:a", "192k", "-ar", "44100",
      "-t", total.toFixed(3), "-movflags", "+faststart", out,
    ];
    execFileSync(ffmpegPath(), args, { stdio: ["ignore", "ignore", "inherit"] });
  });
}

const originals = await applyPatches(scenario.patches);
// 途中で止めても、撮影用のコードが残らないようにする
process.on("SIGINT", async () => {
  await restore(originals);
  process.exit(130);
});
let best = null;
let tmp;
let overlays;
try {
  // 3倍の解像度で録画するには、Chrome をこの設定で起動する必要がある
  // クラウドでは、入っている Chromium の場所を PW_CHROMIUM で渡す
  const browser = await chromium.launch({
    executablePath: process.env.PW_CHROMIUM,
    args: [`--force-device-scale-factor=${SCALE}`],
  });
  // 書き換えたら、先に一度開いて組み直しを済ませる。済ませないと、撮っている途中でページが読み込み直されて最初に戻る
  if (originals.length > 0) {
    const warmup = await browser.newPage();
    await warmup.goto(`${BASE_URL}${PAGE_PATH}`);
    await warmup.waitForTimeout(8000);
    await warmup.close();
  }
  tmp = await mkdtemp(path.join(os.tmpdir(), "pikopla-short-"));
  for (let i = 0; i < takes; i++) {
    const take = await recordTake(browser);
    console.log(`${i + 1} 回目: 点数 ${take.score}${take.note ? `（${take.note}）` : ""}、${(take.frames.length / FPS).toFixed(1)} 秒、見どころの音 ${take.accents.length} 回`);
    if (!best || take.score > best.score) best = take;
  }
  // 帯と字幕の画像は、使う回が決まってから作る（字幕は回ごとに出した秒が違う）
  overlays = await renderOverlays(browser, tmp, best.captions);
  await browser.close();
} finally {
  await restore(originals);
}

await mkdir(path.dirname(path.resolve(outPath)), { recursive: true });
const raw = path.join(tmp, "raw.mp4");
await encodeRaw(best.frames, raw);
const played = best.frames.length / FPS;
for (const version of VERSIONS) {
  const out = outPath.replace(/\.mp4$/, "") + version.suffix + ".mp4";
  await encodeVersion({ raw, played, accents: best.accents, captions: best.captions, overlays, version, dir: tmp, out });
  console.log(`${out} を作りました（点数 ${best.score}、${(played + version.end).toFixed(1)} 秒）`);
}
await rm(tmp, { recursive: true, force: true });
