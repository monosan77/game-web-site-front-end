// ゲーム・ツールの画面を、いくつかの端末サイズで撮る（画像と GIF）。使い方は references/preview.md。
//
//   node .claude/skills/create-game/scripts/capture-preview.mjs <シナリオ.mjs> <出力フォルダ> [--thumbnails]
//
// シナリオは、どの画面をどのタイミングで撮るかを書いた ES モジュール（references/preview.md の例）。
// 出力フォルダに PNG・GIF と、それを並べた README.md を作る。
// --thumbnails を付けると、サムネイルの候補（シナリオの thumbnails）だけを撮る。候補は thumbnails.json に記録し、
// 付けずに撮り直したときも README に載せる。
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import gifenc from "gifenc";
import { PNG } from "pngjs";

const { GIFEncoder, applyPalette, quantize } = gifenc;

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";

// 端末サイズ（references/preview.md「端末サイズ」）
const SIZES = [
  { id: "phone-small", label: "スマホ小 360×640", width: 360, height: 640, mobile: true, show: 180 },
  { id: "phone", label: "スマホ 393×852", width: 393, height: 852, mobile: true, show: 200 },
  { id: "phone-landscape", label: "スマホ横 852×393", width: 852, height: 393, mobile: true, show: 420, gameOnly: true },
  { id: "tablet", label: "タブレット 820×1180", width: 820, height: 1180, mobile: true, show: 300 },
  { id: "pc", label: "PC 1366×768", width: 1366, height: 768, mobile: false, show: 600 },
];
// GIF を撮るサイズ（すべてだと時間がかかるため）
const MOVIE_SIZES = ["phone", "pc"];
// GIF のコマを撮る間隔（ミリ秒）と、長さの上限
const FRAME_INTERVAL = 200;
const MOVIE_LIMIT = 20_000;

// サムネイルを撮る画面（今あるサムネイルに合わせ、PC の画面のゲーム部分を切り抜く）と、候補の数の上限
const THUMBNAIL_SIZE = { id: "thumbnail", width: 1366, height: 768, mobile: false };
const THUMBNAIL_SCALE = 1.5;
const THUMBNAIL_LIMIT = 3;

const args = process.argv.slice(2);
const thumbnailsOnly = args.includes("--thumbnails");
const [scenarioPath, outDir] = args.filter((a) => !a.startsWith("--"));
if (!scenarioPath || !outDir) {
  console.error("使い方: node capture-preview.mjs <シナリオ.mjs> <出力フォルダ> [--thumbnails]");
  process.exit(1);
}
const scenario = await import(pathToFileURL(path.resolve(scenarioPath)).href);
const sizes = SIZES.filter((s) => !s.gameOnly || scenario.landscape);
await mkdir(outDir, { recursive: true });

// クラウドでは、入っている Chromium の場所を PW_CHROMIUM で渡す（capture-short.mjs と同じ）
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM });
// shots[name] = { caption, files: { sizeId: file } }
const shots = new Map();
const movies = [];
const errors = [];
// thumbnails = [{ file, caption }]（1つ目が PR に入れるもの）
const thumbnailsFile = path.join(outDir, "thumbnails.json");
let thumbnails = JSON.parse(await readFile(thumbnailsFile, "utf8").catch(() => "[]"));

try {
  if (thumbnailsOnly) {
    if (!scenario.thumbnails) throw new Error("シナリオに thumbnails がない");
    thumbnails = [];
    const page = await newPage(THUMBNAIL_SIZE, THUMBNAIL_SCALE);
    // target は切り抜く要素（Locator）。省くと、ゲームはスコア・本体・操作の案内、ツールは本体の中身
    const candidate = async (caption, target) => {
      if (thumbnails.length >= THUMBNAIL_LIMIT) throw new Error(`サムネイルの候補は${THUMBNAIL_LIMIT}つまで`);
      const file = `thumbnail-${thumbnails.length + 1}.png`;
      await page.waitForTimeout(300);
      const parts =
        target ??
        page.locator('[data-testid="game-body"]').locator("..").or(page.getByTestId("tool-body")).locator(":scope > *");
      await page.screenshot({ path: path.join(outDir, file), clip: await thumbnailClip(page, parts), fullPage: true });
      thumbnails.push({ file, caption });
      console.log(`  ${file}`);
    };
    console.log("サムネイルの候補");
    await scenario.thumbnails(page, { candidate, baseURL: BASE_URL });
    await page.context().close();
    await writeFile(thumbnailsFile, JSON.stringify(thumbnails, null, 2));
  }

  for (const size of thumbnailsOnly ? [] : sizes) {
    const page = await newPage(size, 2);
    let n = 0;
    const shot = async (name, caption, { fullPage = false } = {}) => {
      n += 1;
      const file = `${String(n).padStart(2, "0")}-${name}-${size.id}.png`;
      await page.waitForTimeout(300); // アニメーションが落ち着くのを待つ
      await page.screenshot({ path: path.join(outDir, file), fullPage });
      if (!shots.has(name)) shots.set(name, { caption, files: {} });
      shots.get(name).files[size.id] = file;
      console.log(`  ${file}`);
    };
    console.log(`${size.label}`);
    await scenario.shots(page, { shot, size, baseURL: BASE_URL });
    await page.context().close();
  }

  if (scenario.movie && !thumbnailsOnly) {
    for (const size of sizes.filter((s) => MOVIE_SIZES.includes(s.id))) {
      // GIF は重くならないよう、等倍で撮る
      const page = await newPage(size, 1);
      const file = `movie-${size.id}.gif`;
      console.log(`${size.label} の GIF`);
      const frames = await record(page, () => scenario.movie(page, { size, baseURL: BASE_URL }));
      await writeFile(path.join(outDir, file), encodeGif(frames));
      movies.push({ size, file, seconds: (frames.at(-1).at - frames[0].at) / 1000 });
      console.log(`  ${file}（${frames.length}コマ）`);
      await page.context().close();
    }
  }
} finally {
  await browser.close();
}

await writeFile(path.join(outDir, "README.md"), readme());
if (errors.length > 0) {
  console.log(`\nブラウザのエラー（${errors.length}件）:`);
  for (const e of [...new Set(errors)]) console.log(`  ${e}`);
}
console.log(`\n${outDir}/README.md を作りました`);

async function newPage(size, scale) {
  const context = await browser.newContext({
    baseURL: BASE_URL,
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: scale,
    isMobile: size.mobile,
    hasTouch: size.mobile,
    locale: "ja-JP",
    timezoneId: "Asia/Tokyo",
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(`[${size.id}] ${e.message}`));
  return page;
}

// 要素（複数ならそれらを囲む範囲）を真ん中にして、まわりを少し含めた 3:2 の範囲。
// カードは横長で object-cover のため、正方形だと上下が切れる
async function thumbnailClip(page, target) {
  await target.first().scrollIntoViewIfNeeded();
  const boxes = (await Promise.all((await target.all()).map((t) => t.boundingBox()))).filter(Boolean);
  const left = Math.min(...boxes.map((b) => b.x));
  const top = Math.min(...boxes.map((b) => b.y));
  const box = {
    x: left,
    y: top,
    width: Math.max(...boxes.map((b) => b.x + b.width)) - left,
    height: Math.max(...boxes.map((b) => b.y + b.height)) - top,
  };
  const scroll = await page.evaluate(() => ({ x: window.scrollX, y: window.scrollY, w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight }));
  const PADDING = 24;
  let width = box.width + PADDING * 2;
  let height = box.height + PADDING * 2;
  if (width / height < 1.5) width = height * 1.5;
  else height = width / 1.5;
  width = Math.min(width, scroll.w);
  height = Math.min(height, width / 1.5);
  const cx = box.x + scroll.x + box.width / 2;
  const cy = box.y + scroll.y + box.height / 2;
  const x = Math.min(Math.max(cx - width / 2, 0), scroll.w - width);
  const y = Math.min(Math.max(cy - height / 2, 0), scroll.h - height);
  return { x, y, width, height };
}

// fn を実行している間の画面を、ブラウザの画面配信（screencast）で受け取る。
// 画面が変わったときだけ届くので、FRAME_INTERVAL ごとに、その時点で最新の画面を1コマにする。
async function record(page, fn) {
  const received = [];
  const cdp = await page.context().newCDPSession(page);
  cdp.on("Page.screencastFrame", ({ data, sessionId }) => {
    received.push({ at: Date.now(), png: Buffer.from(data, "base64") });
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  const viewport = page.viewportSize();
  await cdp.send("Page.startScreencast", { format: "png", maxWidth: viewport.width, maxHeight: viewport.height });
  const started = Date.now();
  try {
    await fn();
    await page.waitForTimeout(1000); // 最後の画面を少し見せる
  } finally {
    await cdp.send("Page.stopScreencast");
    await cdp.detach();
  }
  const ended = Math.min(Date.now(), started + MOVIE_LIMIT);
  // 読み込み中の白い画面を飛ばすため、最初に届いた画面から始める
  const frames = [];
  let i = -1;
  for (let t = received[0].at; t <= ended; t += FRAME_INTERVAL) {
    while (i + 1 < received.length && received[i + 1].at <= t) i += 1;
    if (frames.at(-1)?.png === received[i].png) continue; // 変わっていなければ前のコマを伸ばす
    frames.push({ at: t, png: received[i].png });
  }
  frames.push({ at: ended, png: frames.at(-1).png });
  return frames;
}

function encodeGif(frames) {
  const gif = GIFEncoder();
  for (let i = 0; i < frames.length - 1; i++) {
    const { width, height, data } = PNG.sync.read(frames[i].png);
    const palette = quantize(data, 256);
    gif.writeFrame(applyPalette(data, palette), width, height, {
      palette,
      delay: frames[i + 1].at - frames[i].at,
    });
  }
  gif.finish();
  return gif.bytes();
}

function readme() {
  const lines = [`# ${scenario.title ?? scenario.slug}`, ""];
  lines.push(`撮った日時: ${new Date().toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" })}`, "");
  if (scenario.note) lines.push(scenario.note, "");
  lines.push("端末サイズ: " + sizes.map((s) => s.label).join(" / "), "");
  if (thumbnails.length > 0) {
    lines.push("## サムネイルの候補", "");
    lines.push("1 を PR に入れています。ほかにしたいときは番号で伝えてください。実際の見え方は、下の「詳細ページ」の画像で確かめられます。", "");
    thumbnails.forEach((t, i) => {
      lines.push(`**${i + 1}. ${t.caption}**${i === 0 ? "（PR に入れたもの）" : ""}`, "");
      lines.push(`<img src="${t.file}" width="400">`, "");
    });
  }
  if (movies.length > 0) {
    lines.push("## 動き", "");
    for (const m of movies) {
      lines.push(`**${m.size.label}**（${m.seconds.toFixed(0)}秒）`, "");
      lines.push(`<img src="${m.file}" width="${m.size.show}">`, "");
    }
  }
  for (const [, { caption, files }] of shots) {
    lines.push(`## ${caption}`, "");
    for (const size of sizes) {
      const file = files[size.id];
      if (file) lines.push(`<img src="${file}" width="${size.show}" title="${size.label}">`);
    }
    lines.push("", sizes.filter((s) => files[s.id]).map((s) => s.label).join(" / "), "");
  }
  return lines.join("\n");
}
