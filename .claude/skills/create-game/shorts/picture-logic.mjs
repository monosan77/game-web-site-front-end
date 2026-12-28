// イラストロジックの紹介動画: 10×10 の盤を、なぞって塗り進め、最後に色が付いて絵が完成する
// 答えは、画面の数字（行・列の aria-label）と pictures.ts を突き合わせて見つける（ゲームのコードは書き換えない）
import { readFileSync } from "node:fs";

export const slug = "picture-logic";
export const title = "イラストロジック";
export const catchCopy = "数字を解くと、絵が出てくる";
export const hook = "これ、<br>何の絵？";
export const takes = 1;
export const playSeconds = 20;
// じっくり考えて解くパズルなので、落ち着いた calm
export const bgm = { style: "calm" };

// 完成したあとの結果の画面が録画に映らないよう、撮影のときだけ、完成した絵を長く見せる
export const patches = [
  {
    file: "src/app/play/[slug]/_games/pictureLogic/constants.ts",
    find: "export const CLEAR_DELAY_MS = 3600;",
    replace: "export const CLEAR_DELAY_MS = 60000;",
  },
];

export const css = `main .flex.items-stretch.gap-3 { display: none !important; }`;

// 動画で見せる絵（色の数が多く、何の絵か分かりやすいもの）
const WANTED = ["ひまわり", "ちょうちょ", "ロボット"];

const source = readFileSync(
  new URL("../../../../src/app/play/[slug]/_games/pictureLogic/pictures.ts", import.meta.url),
  "utf8",
);
const pictures = [...source.matchAll(/p\(\s*"([^"]+)",\s*["`]([^"`]+)["`]/g)].map(([, name, rows]) => ({
  name,
  rows: rows.trim().split(/\s+/),
}));
const hintsOf = (line) => [...line.matchAll(/[a-z]+/g)].map((m) => m[0].length).join(" ") || "0";

// 画面の数字と同じ絵を探し、塗るマスの並びを返す
export async function findAnswer(page) {
  const read = async (unit) =>
    (await page.locator(`[aria-label*="${unit}目 "]`).evaluateAll((all) => all.map((e) => e.getAttribute("aria-label")))).map(
      (label) => label.replace(/^.*目 /, ""),
    );
  const rowHints = (await read("行")).join("/");
  const colHints = (await read("列")).join("/");
  for (const { name, rows } of pictures)
    for (const grid of [rows, rows.map((row) => [...row].reverse().join(""))]) {
      const cols = [...grid[0]].map((_, c) => grid.map((row) => row[c]).join(""));
      if (grid.map(hintsOf).join("/") === rowHints && cols.map(hintsOf).join("/") === colHints) return { name, grid };
    }
  throw new Error(`答えが見つからない: ${rowHints} | ${colHints}`);
}

// 続けて塗るところ（横の並び）を、長い順に並べる。大きい数字から埋める、人の解き方に近い順
export function runsOf(grid) {
  return grid
    .flatMap((line, row) => [...line.matchAll(/[a-z]+/g)].map((m) => ({ row, from: m.index, to: m.index + m[0].length - 1 })))
    .sort((a, b) => b.to - b.from - (a.to - a.from) || a.row - b.row);
}

// 1つの並びを、指でなぞって塗る
export async function drawRun(page, size, { row, from, to }, msPerCell = 45) {
  const box = await page.getByTestId("picture-cells").boundingBox();
  const at = (col) => [box.x + ((col + 0.5) / size) * box.width, box.y + ((row + 0.5) / size) * box.height];
  await page.mouse.move(...at(from));
  await page.mouse.down();
  for (let col = from + 1; col <= to; col++) {
    await page.mouse.move(...at(col));
    await page.waitForTimeout(msPerCell);
  }
  await page.mouse.up();
}

let answer = null;

export async function prepare(page) {
  // 出る絵は選べないので、見せたい絵が出るまで「最初から」をくり返す
  for (let i = 0; i < 60; i++) {
    await page.getByRole("button", { name: /^10×10/ }).click();
    answer = await findAnswer(page);
    if (WANTED.includes(answer.name)) break;
    await page.getByRole("button", { name: "リスタート" }).click();
  }
  await page.waitForTimeout(400);
}

export async function play(page, { until, mark }) {
  const runs = runsOf(answer.grid);
  // 完成した絵を最後の5秒ほど見せる。残りの時間を、並びの数で割って進める
  const finishAt = until - 5200;
  let lastMark = 0;
  for (const [i, run] of runs.entries()) {
    await drawRun(page, 10, run, 35);
    if (i - lastMark >= 6) {
      mark("small");
      lastMark = i;
    }
    await page.waitForTimeout(Math.max(40, (finishAt - Date.now()) / (runs.length - i)) * 0.8);
  }
  const solved = (await page.locator("[data-phase]").first().getAttribute("data-phase")) === "cleared";
  if (solved) mark("big");
  await page.waitForTimeout(Math.max(0, until - Date.now()));
  return { score: solved ? 10 : 0, note: `${answer.name}${solved ? "が完成" : "（完成しなかった）"}` };
}
