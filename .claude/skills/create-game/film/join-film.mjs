// ステージごとに書き出した実況の動画を、画質を落とさずに1本につなぎ、目次（説明文に貼る時刻）を出す
//
//   node join-film.mjs <ステージごとの動画のフォルダ> <出力する mp4>
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { talks } from "./films.mjs";
import { tool } from "./stage-page.mjs";

const [dir, out] = process.argv.slice(2);
const ffmpeg = path.join(tool("ffmpeg-static"), "ffmpeg");
const { films } = JSON.parse(readFileSync(new URL("./chapter1.json", import.meta.url), "utf8"));
const list = path.join(dir, "list.txt");
writeFileSync(list, Object.values(talks).map(({ slug }) => `file '${path.resolve(dir, slug)}.mp4'\n`).join(""));
// 音はつなぎ目がずれないよう、作り直す
const { status, stderr } = spawnSync(ffmpeg, ["-y", "-f", "concat", "-safe", "0", "-i", list, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out]);
if (status) throw new Error(String(stderr).slice(-800));
let at = 0;
for (const { id, name, length } of films) {
  console.log(`${Math.floor(at / 60)}:${String(Math.floor(at % 60)).padStart(2, "0")} ${name ? `${id} ${name}` : "はじめに"}`);
  at += length;
}
