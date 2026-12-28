// イラストロジックの絵（pictures.ts）が決まりどおりかを確かめる。絵を足したら実行する:
//   node --experimental-strip-types scripts/check-picture-logic.mjs（--show で絵も表示する）
// 1本の行・列だけを見て決まるマスを塗る・消すのをくり返し、全部決まれば「論理だけで解ける」（答えも1つに決まる）
import { PICTURES } from "../src/app/play/[slug]/_games/pictureLogic/pictures.ts";

const COLORS = "roygdbsvpntekw.";
const hintsOf = (line) => (line.join("").match(/1+/g) ?? []).map((run) => run.length);

// 数字どおりの並べ方をすべて作る
function arrangements(hints, length) {
  if (hints.length === 0) return [new Array(length).fill(0)];
  const [first, ...rest] = hints;
  const restLength = rest.reduce((sum, n) => sum + n + 1, 0);
  const result = [];
  for (let gap = 0; gap + first + restLength <= length; gap++) {
    const head = [...new Array(gap).fill(0), ...new Array(first).fill(1), ...(rest.length > 0 ? [0] : [])];
    for (const tail of arrangements(rest, length - head.length)) result.push([...head, ...tail]);
  }
  return result;
}

// 解けたら、かかった周回数を返す。解けなければ null
function solve(answer) {
  const n = answer.length;
  const grid = answer.map((row) => row.map(() => null));
  const lines = answer.flatMap((_, i) => [
    { cells: answer.map((_, j) => [i, j]), options: arrangements(hintsOf(answer[i]), n) },
    { cells: answer.map((_, j) => [j, i]), options: arrangements(hintsOf(answer.map((row) => row[i])), n) },
  ]);
  for (let round = 1; ; round++) {
    let changed = false;
    for (const line of lines) {
      line.options = line.options.filter((o) =>
        line.cells.every(([r, c], j) => grid[r][c] === null || grid[r][c] === o[j]),
      );
      line.cells.forEach(([r, c], j) => {
        if (grid[r][c] === null && line.options.every((o) => o[j] === line.options[0][j])) {
          grid[r][c] = line.options[0][j];
          changed = true;
        }
      });
    }
    if (grid.every((row) => row.every((cell) => cell !== null))) return round;
    if (!changed) return null;
  }
}

let failed = 0;
for (const [size, pictures] of Object.entries(PICTURES)) {
  const n = Number(size);
  let maxHints = 0;
  const seen = new Set();
  for (const { name, rows } of pictures) {
    const problems = [];
    if (rows.length !== n || rows.some((row) => row.length !== n)) problems.push("大きさが違う");
    if (rows.some((row) => [...row].some((char) => !COLORS.includes(char)))) problems.push("知らない色");
    if (seen.has(name)) problems.push("名前が重なっている");
    seen.add(name);
    let round = null;
    if (problems.length === 0) {
      const answer = rows.map((row) => [...row].map((char) => (char === "." ? 0 : 1)));
      round = solve(answer);
      if (round === null) problems.push("論理だけでは解けない");
      for (let i = 0; i < n; i++)
        maxHints = Math.max(maxHints, hintsOf(answer[i]).length, hintsOf(answer.map((row) => row[i])).length);
    }
    if (problems.length > 0) failed++;
    console.log(`${problems.length > 0 ? "FAIL" : "ok"} ${n}×${n} ${name} ${problems.join("・") || `${round}周`}`);
    if (process.argv.includes("--show") || problems.length > 0)
      console.log(rows.map((row) => "   " + [...row].map((c) => (c === "." ? "・" : "■")).join("")).join("\n"));
  }
  console.log(`${n}×${n}: ${pictures.length}枚・1列の数字は最大${maxHints}個`);
}
process.exit(failed > 0 ? 1 : 0);
