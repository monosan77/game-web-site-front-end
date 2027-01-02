// 台本から声を作り、場面の長さと速さを決めて、時刻の表（chapter1.json）を書き出す
//
//   node voice.mjs <声を置くフォルダ>
//
// VOICEVOX のエンジンを動かしておく: docker run -d -p 127.0.0.1:50021:50021 voicevox/voicevox_engine:cpu-latest
// 声を使った動画には「VOICEVOX:ずんだもん」「VOICEVOX:四国めたん」と書く（利用条件）
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stages, VOICES } from "./chapter1-script.mjs";

const ENGINE = process.env.VOICEVOX ?? "http://127.0.0.1:50021";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const dir = process.argv[2];
mkdirSync(dir, { recursive: true });
// 読み間違えた言葉だけ、かなで読ませる（字幕はそのまま）。台本を変えたら audio_query の kana で確かめる
const READ = [
  [/(?<!曲がり)角(?=を|で|に)/g, "かど"],
  ["中から", "なかから"],
  ["勝ったのだ", "かったのだ"],
];
const GAP = 0.32;
const plays = JSON.parse(readFileSync(path.join(HERE, "plays.json"), "utf8"));

// 声の wav（24kHz・16bit・モノラル）を作り、長さを返す。同じセリフは作り直さない
async function speak(who, text, mood = "normal") {
  const speaker = VOICES[who].style[mood];
  text = READ.reduce((said, [from, to]) => said.replace(from, to), text);
  const file = `${createHash("sha1").update(`${speaker}|${text}|1`).digest("hex").slice(0, 12)}.wav`;
  const at = path.join(dir, file);
  if (!existsSync(at)) {
    const post = (url, body) => fetch(`${ENGINE}${url}`, { method: "POST", body, headers: { "content-type": "application/json" } });
    const query = await (await post(`/audio_query?speaker=${speaker}&text=${encodeURIComponent(text)}`)).json();
    Object.assign(query, { speedScale: 1.14, intonationScale: 1.12, prePhonemeLength: 0.04, postPhonemeLength: 0.06, outputSamplingRate: 24000, outputStereo: false });
    const voice = await post(`/synthesis?speaker=${speaker}`, JSON.stringify(query));
    if (!voice.ok) throw new Error(`声を作れない: ${text}`);
    writeFileSync(at, Buffer.from(await voice.arrayBuffer()));
  }
  return { file, length: (readFileSync(at).length - 44) / 48000 };
}

const films = [];
for (const { id, name, parts } of stages) {
  const scenes = [];
  let card = null;
  for (const { play, from, close, label, beats, shots, headline, card: shown, say: told } of parts) {
    const n = scenes.length;
    if (shots) {
      // 1つの話を、同じ長さに分けた場面にまたがって流す。2つ目からは字幕だけを引き継ぐ
      const lines = [];
      let t = 0;
      for (const [who, text, mood] of told) {
        const { file, length } = await speak(who, text, mood);
        lines.push({ t, end: t + length, who, text, file });
        t += length + GAP;
      }
      const length = Math.ceil((t / shots.length) * 30) / 30;
      for (const [i, shot] of shots.entries()) {
        const at = i * length;
        scenes.push({
          name: `${id}-${n + i}`, play: shot.play, from: shot.from, label: shot.label, headline, length, start: null, places: [],
          runs: [{ until: length, rate: (shot.to - shot.from) / length }],
          lines: lines.map((line) => ({ ...line, t: line.t - at, end: line.end - at, ...(i && { mute: true }) })),
          cards: [{ t: 0, card: shown }],
        });
      }
      console.log(`${id}-${n}〜\t${shots.length}場面 × ${length.toFixed(1)} 秒`);
      continue;
    }
    let [t, game] = [0, from];
    const scene = { name: `${id}-${n}`, play, from, close, label, runs: [], lines: [], cards: [], places: [], start: null };
    for (const { to, hold, say, place = [], card: next, wait = 0.45 } of beats) {
      const begin = t;
      if (next) card = next;
      scene.cards.push({ t: begin, card });
      const at = [];
      for (const [who, text, mood] of say) {
        const { file, length } = await speak(who, text, mood);
        at.push(t);
        scene.lines.push({ t, end: t + length, who, text, file });
        t += length + GAP;
      }
      t += wait;
      for (const [line, count] of place) scene.places.push({ t: at[line] + 0.5, count });
      let rate = hold ? 1 : 0;
      if (to !== undefined) {
        if (game < 0) {
          game = 0;
          scene.start = begin;
        }
        rate = (to - game) / (t - begin);
        game = to;
        if (rate < 0.5 || rate > 11) console.log(`★ 速さが極端: ${id} ${to} ${rate.toFixed(2)}`);
      }
      scene.runs.push({ until: t, rate });
      console.log(`${scene.name}\t${begin.toFixed(1)}〜${t.toFixed(1)}\t×${rate.toFixed(1)}\t${say[0][1]}`);
    }
    if (from < 0 && scene.start === null) throw new Error(`${scene.name}: 始まらない`);
    if (!plays[play]) throw new Error(`記録がない: ${play}`);
    scene.length = Math.ceil(t * 30) / 30;
    scenes.push(scene);
  }
  const length = scenes.reduce((sum, s) => sum + s.length, 0);
  films.push({ id, name, length, scenes });
  console.log(`== ${id}: ${length.toFixed(1)} 秒`);
}
const voices = Object.fromEntries(Object.entries(VOICES).map(([who, { name, color }]) => [who, { name, color }]));
writeFileSync(path.join(HERE, "chapter1.json"), `${JSON.stringify({ voices, films })}\n`);
console.log(`合計 ${(films.reduce((sum, f) => sum + f.length, 0) / 60).toFixed(1)} 分`);
