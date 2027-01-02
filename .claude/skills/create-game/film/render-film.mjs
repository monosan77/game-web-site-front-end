// 第七採掘基地の紹介動画（縦長 1080×1920・30fps・MP4）を書き出す。使い方は references/preview.md「7. 紹介動画」
//
//   node render-film.mjs scenes <作業フォルダ> [場面の名前,…]   場面を1コマずつ描いて、画像でためる（重い。場面ごとに分けて同時に動かせる）
//   node render-film.mjs film <作業フォルダ> <出力フォルダ>       字幕と音を重ねて、X 用とショート用の2本を書き出す
//
// 画面を録画するのではなく、時計を止めて1コマずつ描くので、遅いパソコンでもカクつかない。開発サーバーも back-end も要らない
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as film from "./outpost-film.mjs";
import { bundle, bundleScript, launch, tool } from "./stage-page.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FPS = 30;
// これより大きいと、うるさいと言われた（references/preview.md）
const LOUDNESS = -17;
const [mode, work, third] = process.argv.slice(2);
if (!["scenes", "film"].includes(mode) || !work || (mode === "film" && !third)) {
  console.error("使い方: node render-film.mjs scenes <作業フォルダ> [場面,…] ／ node render-film.mjs film <作業フォルダ> <出力フォルダ>");
  process.exit(1);
}
const ORIGIN = "http://film.test";
const MIME = { ".html": "text/html", ".jpg": "image/jpeg", ".css": "text/css", ".woff2": "font/woff2", ".woff": "font/woff", ".js": "text/javascript" };
const open = async (browser, html, viewport, scale, roots = {}) => {
  const page = await browser.newPage({ viewport, deviceScaleFactor: scale });
  page.on("pageerror", (error) => console.error(error));
  await page.route(`${ORIGIN}/**`, (route) => {
    const [, root, ...rest] = decodeURIComponent(new URL(route.request().url()).pathname).split("/");
    if (!root) return route.fulfill({ contentType: "text/html; charset=utf-8", body: html });
    if (!roots[root]) return route.fulfill({ status: 404 });
    const file = path.join(roots[root], ...rest);
    return route.fulfill({ contentType: MIME[path.extname(file)], body: readFileSync(file) });
  });
  await page.goto(ORIGIN);
  return page;
};
const image = (url) => Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
const name = (i) => `${String(i).padStart(4, "0")}.jpg`;

const browser = await launch();
if (mode === "scenes") {
  const html = await bundle();
  for (const scene of third ? third.split(",") : film.order) {
    const page = await open(browser, html, { width: 540, height: 960 }, 2);
    const index = await page.evaluate((scene) => window.film.list.findIndex((s) => s.name === scene), scene);
    const { frames } = await page.evaluate((i) => window.film.list[i], index);
    const dir = path.join(work, scene);
    mkdirSync(dir, { recursive: true });
    await page.evaluate((i) => window.film.open(i), index);
    const started = Date.now();
    for (let i = 0; i < frames; i++) writeFileSync(path.join(dir, name(i)), image(await page.evaluate(() => window.film.next(true))));
    writeFileSync(path.join(dir, "log.json"), JSON.stringify({ frames, log: await page.evaluate(() => window.film.log) }));
    console.log(`${scene}: ${frames} コマ、${((Date.now() - started) / 1000).toFixed(0)} 秒`);
    await page.close();
  }
} else {
  const scenes = film.order.map((scene) => ({ name: scene, ...JSON.parse(readFileSync(path.join(work, scene, "log.json"), "utf8")) }));
  const files = scenes.flatMap((s) => Array.from({ length: s.frames }, (_, i) => `${s.name}/${name(i)}`));
  let start = 0;
  const log = [];
  for (const { frames, log: entries } of scenes) {
    for (const { t, event } of entries) log.push({ t: start + t, event });
    start += frames / FPS;
  }
  const ffmpeg = path.join(tool("ffmpeg-static"), "ffmpeg");
  const sound = `<script>${await bundleScript("outpost-sound.ts")}</script>`;
  const html =
    `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/dela/400.css"><link rel="stylesheet" href="/zen/900.css">` +
    `<script>${readFileSync(path.join(HERE, "compose.js"), "utf8")}</script>`;
  const roots = {
    dela: tool("@fontsource/dela-gothic-one"),
    zen: tool("@fontsource/zen-kaku-gothic-new"),
    work: path.resolve(work),
  };
  mkdirSync(third, { recursive: true });
  await Promise.all(
    film.versions.map(async (version) => {
      const total = start + version.end;
      const wav = path.join(work, `sound${version.suffix}.raw`);
      const ears = await open(browser, sound, { width: 100, height: 100 }, 1);
      writeFileSync(wav, Buffer.from(await ears.evaluate(([a, b, c]) => window.renderSound(a, b, c), [log, start, total]), "base64"));
      await ears.close();

      const page = await open(browser, html, { width: 540, height: 960 }, 1, roots);
      await page.evaluate(
        async ([film, scenes, fps, art]) => {
          const text = film.captions.flatMap(({ lines, note }) => [...lines, note ?? ""]).join("") + "第七採掘基地ピコプラ";
          await document.fonts.load('40px "Dela Gothic One"', text);
          await document.fonts.load('900 40px "Zen Kaku Gothic New"', "無料・登録なし｜ピコプラ pikopla.com本格3Dタワーディフェンスで、すぐ遊べるスマホでもPCでも");
          const load = (src) => {
            const img = new Image();
            img.src = src;
            return img.decode().then(() => img);
          };
          window.load = load;
          window.art = await load(art);
          window.composer = window.compose(film, scenes, fps);
        },
        [{ beat: film.beat, captions: film.captions }, scenes.map(({ name, frames }) => ({ name, frames })), FPS, `/work/${film.background.scene}/${name(film.background.frame)}`],
      );
      const out = path.join(third, `${film.slug}${version.suffix}.mp4`);
      const fade = Math.min(1.2, version.end * 0.4);
      const encoder = spawn(ffmpeg, [
        "-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "pipe:0",
        "-f", "s16le", "-ar", "44100", "-ac", "2", "-i", wav,
        "-c:v", "libx264", "-preset", "medium", "-crf", "29", "-maxrate", "3.6M", "-bufsize", "7M", "-pix_fmt", "yuv420p",
        "-af", `loudnorm=I=${LOUDNESS}:TP=-1.5:LRA=11,afade=t=out:st=${(total - fade).toFixed(3)}:d=${fade}`,
        "-c:a", "aac", "-b:a", "192k", "-ar", "44100", "-t", total.toFixed(3), "-movflags", "+faststart", out,
      ], { stdio: ["pipe", "ignore", "inherit"] });
      const done = new Promise((resolve) => encoder.on("close", resolve));
      for (let i = 0; i < Math.round(total * FPS); i++) {
        const url = await page.evaluate(
          async ([i, src, version]) => window.composer.draw(i, src && (await window.load(src)), window.art, version),
          [i, files[i] ? `/work/${files[i]}` : null, version],
        );
        if (!encoder.stdin.write(image(url))) await new Promise((resolve) => encoder.stdin.once("drain", resolve));
      }
      encoder.stdin.end();
      if ((await done) !== 0) throw new Error("ffmpeg が失敗した");
      console.log(`${out}（${total.toFixed(1)} 秒）`);
      execFileSync(ffmpeg, ["-y", "-loglevel", "error", "-i", out, "-frames:v", "1", path.join(work, `first${version.suffix}.jpg`)]);
    }),
  );
}
await browser.close();
