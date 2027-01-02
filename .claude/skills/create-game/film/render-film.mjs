// 第七採掘基地の動画（縦長 1080×1920 か横長 1920×1080・30fps・MP4）を書き出す。使い方は references/preview.md「7. 紹介動画」
//
//   node render-film.mjs scenes <動画の名前> <作業フォルダ> [場面の名前,…]   場面を1コマずつ描いて、画像でためる（重い。場面ごとに分けて同時に動かせる）
//   node render-film.mjs film <動画の名前> <作業フォルダ> <出力フォルダ>       字幕と音を重ねて書き出す
//   node render-film.mjs stills <動画の名前> <作業フォルダ> <出力フォルダ>     1秒おきの静止画だけを書き出す（字幕の位置の確認用）
//
// 動画の名前は films.mjs にある（trailer・gun・place・quiz・swarm・guide）
//
// 画面を録画するのではなく、時計を止めて1コマずつ描くので、遅いパソコンでもカクつかない。開発サーバーも back-end も要らない
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { films } from "./films.mjs";
import { bundle, bundleScript, launch, tool } from "./stage-page.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FPS = 30;
// これより大きいと、うるさいと言われた（references/preview.md）
const LOUDNESS = -17;
const [mode, title, work, third] = process.argv.slice(2);
const film = films[title];
if (!film || !["scenes", "film", "stills"].includes(mode) || !work || (mode !== "scenes" && !third)) {
  console.error("使い方: node render-film.mjs scenes <動画> <作業フォルダ> [場面,…] ／ node render-film.mjs film <動画> <作業フォルダ> <出力フォルダ>");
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

// order の1つは、場面の名前か、画面を分けて同時に映す場面の並び
const shots = film.order.map((shot) => (Array.isArray(shot) ? shot : [{ scene: shot, y: 0 }]));
const [width, height] = film.size ?? [540, 960];

const browser = await launch();
if (mode === "scenes") {
  const html = await bundle();
  for (const scene of third ? third.split(",") : shots.flat().map(({ scene }) => scene)) {
    const page = await open(browser, html, { width, height }, 2);
    const index = await page.evaluate((scene) => window.film.list.findIndex((s) => s.name === scene), scene);
    const { frames, size } = await page.evaluate((i) => window.film.list[i], index);
    await page.setViewportSize({ width: size[0], height: size[1] });
    const dir = path.join(work, scene);
    mkdirSync(dir, { recursive: true });
    await page.evaluate((i) => window.film.open(i), index);
    const started = Date.now();
    for (let i = 0; i < frames; i++) writeFileSync(path.join(dir, name(i)), image(await page.evaluate(() => window.film.next(true))));
    writeFileSync(path.join(dir, "log.json"), JSON.stringify({ frames, size, log: await page.evaluate(() => window.film.log), hud: await page.evaluate(() => window.film.hud) }));
    console.log(`${scene}: ${frames} コマ、${((Date.now() - started) / 1000).toFixed(0)} 秒`);
    await page.close();
  }
} else {
  const read = ({ scene, ...rest }) => ({ name: scene, ...rest, ...JSON.parse(readFileSync(path.join(work, scene, "log.json"), "utf8")) });
  const parts = shots.map((shot) => shot.map(read));
  const files = parts.flatMap((part) => Array.from({ length: part[0].frames }, (_, i) => part.map((s) => `/work/${s.name}/${name(i)}`)));
  let start = 0;
  const log = [];
  const starts = {};
  for (const part of parts) {
    starts[part[0].name] = start;
    for (const { log: entries } of part) for (const { t, event } of entries) log.push({ t: start + t, event });
    start += part[0].frames / FPS;
  }
  for (const { scene, at, sound } of film.cues ?? []) log.push({ t: starts[scene] + at, event: { type: "act", sound } });
  log.sort((a, b) => a.t - b.t);
  const tracks = (film.music ?? [{ scene: parts[0][0].name, boss: true }]).map(({ scene, ...rest }) => ({ at: starts[scene], ...rest }));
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
      const draw = async (page, i) =>
        image(
          await page.evaluate(
            async ([i, src, version]) => window.composer.draw(i, src && (await Promise.all(src.map(window.load))), window.art, version),
            [i, files[i] ?? null, version],
          ),
        );
      const page = await open(browser, html, { width, height }, 1, roots);
      await page.evaluate(
        async ([film, parts, fps, art]) => {
          // 字幕に使う文字のフォントだけを読む
          const text = JSON.stringify(film) + "第七採掘基地ピコプラ0123456789/敗北クリア防衛成功！…残り体力撃破";
          await document.fonts.load('40px "Dela Gothic One"', text);
          await document.fonts.load('900 40px "Zen Kaku Gothic New"', text + "無料・登録なし｜ピコプラ pikopla.com本格3Dタワーディフェンスで、すぐ遊べるスマホでもPCでも波基地の耐久両体");
          const load = (src) => {
            const img = new Image();
            img.src = src;
            return img.decode().then(() => img);
          };
          window.load = load;
          window.art = await load(art);
          window.composer = window.compose(film, parts, fps);
        },
        [{ ...film }, parts.map((part) => part.map((s) => ({ ...s, log: undefined }))), FPS, `/work/${film.background.scene}/${name(film.background.frame)}`],
      );
      if (mode === "stills") {
        for (let t = 0.4; t < total; t++) writeFileSync(path.join(third, `${film.slug}${version.suffix}-${name(Math.floor(t))}`), await draw(page, Math.round(t * FPS)));
        return;
      }
      const wav = path.join(work, `sound-${film.slug}${version.suffix}.raw`);
      const ears = await open(browser, sound, { width: 100, height: 100 }, 1);
      writeFileSync(wav, Buffer.from(await ears.evaluate(([a, b, c, d]) => window.renderSound(a, b, c, d), [log, start, total, tracks]), "base64"));
      await ears.close();

      const out = path.join(third, `${film.slug}${version.suffix}.mp4`);
      const fade = Math.min(1.2, version.end * 0.4);
      // 実況の声を、話す時刻に並べて1本にする（<作業フォルダ>/voice に voice.mjs の wav を置いておく）
      const talk = film.talk && path.join(work, `voice-${film.slug}.raw`);
      if (talk) {
        const pcm = new Int16Array(Math.ceil(total * 24000));
        for (const { name, lines } of film.talk.scenes) {
          for (const { t, file, mute } of lines) {
            if (mute) continue;
            const wav = readFileSync(path.join(work, "voice", file));
            pcm.set(new Int16Array(wav.buffer.slice(wav.byteOffset + 44, wav.byteOffset + wav.length)), Math.round((starts[name] + t) * 24000));
          }
        }
        writeFileSync(talk, Buffer.from(pcm.buffer));
      }
      const encoder = spawn(ffmpeg, [
        "-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "pipe:0",
        "-f", "s16le", "-ar", "44100", "-ac", "2", "-i", wav,
        ...(talk ? ["-f", "s16le", "-ar", "24000", "-ac", "1", "-i", talk] : []),
        "-c:v", "libx264", "-preset", "medium", "-crf", "29", "-maxrate", "3.6M", "-bufsize", "7M", "-pix_fmt", "yuv420p",
        ...(talk
          ? // 声をはっきり聞かせるため、曲と効果音は下げ、話しているあいだはさらに下げる
            [
              "-filter_complex",
              `[1:a]loudnorm=I=-25:TP=-7:LRA=9,aresample=44100[g];[2:a]loudnorm=I=-17:TP=-2:LRA=9,aresample=44100,pan=stereo|c0=c0|c1=c0,asplit[v][key];` +
                `[g][key]sidechaincompress=threshold=0.02:ratio=3:attack=30:release=450[low];[low][v]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.8:level=false${version.end ? `,afade=t=out:st=${(total - fade).toFixed(3)}:d=${fade}` : ""}[a]`,
              "-map", "0:v", "-map", "[a]",
            ]
          : ["-af", `loudnorm=I=${LOUDNESS}:TP=-1.5:LRA=11,afade=t=out:st=${(total - fade).toFixed(3)}:d=${fade}`]),
        "-c:a", "aac", "-b:a", "192k", "-ar", "44100", "-t", total.toFixed(3), "-movflags", "+faststart", out,
      ], { stdio: ["pipe", "ignore", "inherit"] });
      const done = new Promise((resolve) => encoder.on("close", resolve));
      for (let i = 0; i < Math.round(total * FPS); i++) {
        if (!encoder.stdin.write(await draw(page, i))) await new Promise((resolve) => encoder.stdin.once("drain", resolve));
      }
      encoder.stdin.end();
      if ((await done) !== 0) throw new Error("ffmpeg が失敗した");
      console.log(`${out}（${total.toFixed(1)} 秒）`);
      execFileSync(ffmpeg, ["-y", "-loglevel", "error", "-i", out, "-frames:v", "1", path.join(work, `first-${film.slug}${version.suffix}.jpg`)]);
    }),
  );
}
await browser.close();
