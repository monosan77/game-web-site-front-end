// ナンプレの盤面（★1〜★5）を作り、src/app/play/[slug]/_games/numberPlace/puzzles.ts に書き出す。
//
//   node scripts/generate-number-place.mjs [1つの★あたりの数（既定 60）]
//
// 盤面は「手筋だけで最後まで解ける（当てずっぽうがいらない）」ものだけを使う。手筋だけで解ければ答えは1つに決まる。
// ★は、解くのに必要だったいちばん難しい手筋で決める（下の LEVELS）。
// 作り方: 答えの盤面をランダムに作り、数字をランダムな順に1つずつ消す。消しても「その★までの手筋で解ける」ときだけ消す。
// 最後に、その★の手筋が実際に必要だったものだけを残す（★4・★5 はできる割合が低いので、1分ほどかかる）。
// ゲームでは、数字の入れ替え・行や列の入れ替え・転置をかけて出すので、同じ盤面には見えない（難しさは変わらない）。
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const COUNT = Number(process.argv[2] ?? 60);
const OUT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../src/app/play/[slug]/_games/numberPlace/puzzles.ts",
);

// ★ごとの手筋
//   1: 入る数字が1つしかないマス（ネイキッドシングル）
//   2: その行・列・ブロックで、そこにしか入らない数字（ヒドゥンシングル）
//   3: ブロックと行・列の絞り込み（ロックされた候補）、ペア（ネイキッド・ヒドゥン）
//   4: 3つ組（ネイキッド・ヒドゥン）、X-Wing
//   5: ソードフィッシュ、XY-Wing、XYZ-Wing
// ★1・★2 は、消しすぎると盤面がスカスカになるので、残す数字の数の下限を決める
const MIN_GIVENS = { 1: 36, 2: 30, 3: 0, 4: 0, 5: 0 };

const ALL = 0x1ff;
const ROWS = [];
const COLS = [];
const BOXES = [];
for (let i = 0; i < 9; i++) {
  ROWS.push([...Array(9)].map((_, j) => i * 9 + j));
  COLS.push([...Array(9)].map((_, j) => j * 9 + i));
  BOXES.push([...Array(9)].map((_, j) => (Math.floor(i / 3) * 3 + Math.floor(j / 3)) * 9 + (i % 3) * 3 + (j % 3)));
}
const UNITS = [...ROWS, ...COLS, ...BOXES];
const rowOf = (c) => Math.floor(c / 9);
const colOf = (c) => c % 9;
const boxOf = (c) => Math.floor(rowOf(c) / 3) * 3 + Math.floor(colOf(c) / 3);
const PEERS = [...Array(81)].map((_, c) => {
  const set = new Set([...ROWS[rowOf(c)], ...COLS[colOf(c)], ...BOXES[boxOf(c)]]);
  set.delete(c);
  return [...set];
});
const sees = (a, b) => a !== b && (rowOf(a) === rowOf(b) || colOf(a) === colOf(b) || boxOf(a) === boxOf(b));
const bit = (d) => 1 << (d - 1);
const popcount = (m) => {
  let n = 0;
  while (m) {
    m &= m - 1;
    n++;
  }
  return n;
};
const digitsOf = (m) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => m & bit(d));

function combinations(list, n, start = 0, acc = [], out = []) {
  if (acc.length === n) {
    out.push(acc.slice());
    return out;
  }
  for (let i = start; i < list.length; i++) {
    acc.push(list[i]);
    combinations(list, n, i + 1, acc, out);
    acc.pop();
  }
  return out;
}

class Board {
  constructor(values) {
    this.values = values.slice();
    this.cand = Array(81).fill(ALL);
    for (let c = 0; c < 81; c++) if (this.values[c]) this.cand[c] = 0;
    for (let c = 0; c < 81; c++) if (this.values[c]) for (const p of PEERS[c]) this.cand[p] &= ~bit(this.values[c]);
  }
  place(c, d) {
    this.values[c] = d;
    this.cand[c] = 0;
    for (const p of PEERS[c]) this.cand[p] &= ~bit(d);
  }
  eliminate(c, mask) {
    if (this.cand[c] & mask) {
      this.cand[c] &= ~mask;
      return true;
    }
    return false;
  }
  solved() {
    return this.values.every((v) => v);
  }
  broken() {
    return this.values.some((v, c) => !v && !this.cand[c]);
  }
}

// --- 手筋（盤面を進めたら true） ---
function nakedSingle(b) {
  for (let c = 0; c < 81; c++) {
    if (!b.values[c] && popcount(b.cand[c]) === 1) {
      b.place(c, digitsOf(b.cand[c])[0]);
      return true;
    }
  }
  return false;
}

function hiddenSingle(b) {
  for (const unit of UNITS) {
    for (let d = 1; d <= 9; d++) {
      const cells = unit.filter((c) => b.cand[c] & bit(d));
      if (cells.length === 1) {
        b.place(cells[0], d);
        return true;
      }
    }
  }
  return false;
}

function lockedCandidates(b) {
  let progress = false;
  for (let d = 1; d <= 9; d++) {
    // ブロックの中で1つの行・列にまとまっている → その行・列のブロックの外から消す
    for (let box = 0; box < 9; box++) {
      const cells = BOXES[box].filter((c) => b.cand[c] & bit(d));
      if (cells.length < 2) continue;
      for (const [lineOf, lines] of [
        [rowOf, ROWS],
        [colOf, COLS],
      ]) {
        const line = lineOf(cells[0]);
        if (cells.every((c) => lineOf(c) === line)) {
          for (const c of lines[line]) if (boxOf(c) !== box && b.eliminate(c, bit(d))) progress = true;
        }
      }
    }
    // 行・列の中で1つのブロックにまとまっている → そのブロックの、その行・列の外から消す
    for (const [lineOf, lines] of [
      [rowOf, ROWS],
      [colOf, COLS],
    ]) {
      for (const line of lines) {
        const cells = line.filter((c) => b.cand[c] & bit(d));
        if (cells.length < 2) continue;
        const box = boxOf(cells[0]);
        if (cells.every((c) => boxOf(c) === box)) {
          for (const c of BOXES[box]) if (lineOf(c) !== lineOf(cells[0]) && b.eliminate(c, bit(d))) progress = true;
        }
      }
    }
    if (progress) return true;
  }
  return false;
}

function nakedSubset(b, n) {
  for (const unit of UNITS) {
    const empty = unit.filter((c) => !b.values[c] && popcount(b.cand[c]) <= n);
    for (const combo of combinations(empty, n)) {
      const union = combo.reduce((m, c) => m | b.cand[c], 0);
      if (popcount(union) !== n) continue;
      let progress = false;
      for (const c of unit) if (!b.values[c] && !combo.includes(c) && b.eliminate(c, union)) progress = true;
      if (progress) return true;
    }
  }
  return false;
}

function hiddenSubset(b, n) {
  for (const unit of UNITS) {
    const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => {
      const count = unit.filter((c) => b.cand[c] & bit(d)).length;
      return count >= 1 && count <= n;
    });
    for (const combo of combinations(digits, n)) {
      const mask = combo.reduce((m, d) => m | bit(d), 0);
      const cells = unit.filter((c) => b.cand[c] & mask);
      if (cells.length !== n) continue;
      let progress = false;
      for (const c of cells) if (b.eliminate(c, ALL & ~mask)) progress = true;
      if (progress) return true;
    }
  }
  return false;
}

// X-Wing（n = 2）・ソードフィッシュ（n = 3）
function fish(b, n) {
  for (let d = 1; d <= 9; d++) {
    for (const [baseLines, coverLines, coverOf] of [
      [ROWS, COLS, colOf],
      [COLS, ROWS, rowOf],
    ]) {
      const bases = baseLines
        .map((line) => line.filter((c) => b.cand[c] & bit(d)))
        .filter((cells) => cells.length >= 2 && cells.length <= n);
      for (const combo of combinations(bases, n)) {
        const covers = new Set(combo.flat().map(coverOf));
        if (covers.size !== n) continue;
        const inBase = new Set(combo.flat());
        let progress = false;
        for (const cover of covers) {
          for (const c of coverLines[cover]) if (!inBase.has(c) && b.eliminate(c, bit(d))) progress = true;
        }
        if (progress) return true;
      }
    }
  }
  return false;
}

function xyWing(b) {
  const pairs = [...Array(81).keys()].filter((c) => !b.values[c] && popcount(b.cand[c]) === 2);
  for (const pivot of pairs) {
    const [x, y] = digitsOf(b.cand[pivot]);
    const wings = pairs.filter((c) => sees(c, pivot));
    for (const a of wings) {
      if (!(b.cand[a] & bit(x)) || b.cand[a] & bit(y)) continue;
      const z = digitsOf(b.cand[a] & ~bit(x))[0];
      for (const w of wings) {
        if (w === a || b.cand[w] !== (bit(y) | bit(z))) continue;
        let progress = false;
        for (let c = 0; c < 81; c++) {
          if (c !== pivot && sees(c, a) && sees(c, w) && b.eliminate(c, bit(z))) progress = true;
        }
        if (progress) return true;
      }
    }
  }
  return false;
}

function xyzWing(b) {
  for (let pivot = 0; pivot < 81; pivot++) {
    if (b.values[pivot] || popcount(b.cand[pivot]) !== 3) continue;
    const wings = PEERS[pivot].filter(
      (c) => !b.values[c] && popcount(b.cand[c]) === 2 && (b.cand[c] & b.cand[pivot]) === b.cand[c],
    );
    for (const [a, w] of combinations(wings, 2)) {
      if ((b.cand[a] | b.cand[w]) !== b.cand[pivot]) continue;
      const common = b.cand[a] & b.cand[w];
      if (popcount(common) !== 1) continue;
      let progress = false;
      for (let c = 0; c < 81; c++) {
        if (c !== pivot && c !== a && c !== w && sees(c, pivot) && sees(c, a) && sees(c, w) && b.eliminate(c, common))
          progress = true;
      }
      if (progress) return true;
    }
  }
  return false;
}

const TECHNIQUES = [
  [1, nakedSingle],
  [2, hiddenSingle],
  [3, lockedCandidates],
  [3, (b) => nakedSubset(b, 2)],
  [3, (b) => hiddenSubset(b, 2)],
  [4, (b) => nakedSubset(b, 3)],
  [4, (b) => hiddenSubset(b, 3)],
  [4, (b) => fish(b, 2)],
  [5, (b) => fish(b, 3)],
  [5, xyWing],
  [5, xyzWing],
];

// maxLevel までの手筋で解く。いちばん易しい手筋から試し、進んだら最初に戻る
function solveLogically(values, maxLevel) {
  const b = new Board(values);
  let used = 0;
  while (!b.solved()) {
    if (b.broken()) return { solved: false, level: used };
    let progressed = false;
    for (const [level, technique] of TECHNIQUES) {
      if (level > maxLevel) break;
      if (technique(b)) {
        used = Math.max(used, level);
        progressed = true;
        break;
      }
    }
    if (!progressed) return { solved: false, level: used };
  }
  return { solved: true, level: used, values: b.values };
}

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function randomFullGrid() {
  const values = Array(81).fill(0);
  function fill(c) {
    if (c === 81) return true;
    for (const d of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
      if (PEERS[c].some((p) => values[p] === d)) continue;
      values[c] = d;
      if (fill(c + 1)) return true;
    }
    values[c] = 0;
    return false;
  }
  fill(0);
  return values;
}

function generate(level) {
  const solution = randomFullGrid();
  const puzzle = solution.slice();
  let givens = 81;
  for (const c of shuffle([...Array(81).keys()])) {
    if (givens <= MIN_GIVENS[level]) break;
    const kept = puzzle[c];
    puzzle[c] = 0;
    if (solveLogically(puzzle, level).solved) givens--;
    else puzzle[c] = kept;
  }
  return { puzzle, level: solveLogically(puzzle, 5).level, givens };
}

const result = {};
const started = Date.now();
for (let level = 1; level <= 5; level++) {
  const list = [];
  let tries = 0;
  while (list.length < COUNT) {
    tries++;
    const { puzzle, level: needed, givens } = generate(level);
    if (needed !== level) continue;
    list.push({ text: puzzle.join("").replaceAll("0", "."), givens });
  }
  result[level] = list;
  const givens = list.map((p) => p.givens);
  console.log(
    `★${level}: ${list.length} 個（${tries} 回作った） 残す数字 ${Math.min(...givens)}〜${Math.max(...givens)}  ${((Date.now() - started) / 1000).toFixed(0)} 秒`,
  );
}

const body = Object.entries(result)
  .map(([level, list]) => `  ${level}: [\n${list.map((p) => `    "${p.text}",`).join("\n")}\n  ],`)
  .join("\n");
writeFileSync(
  OUT,
  `// ★ごとのナンプレの盤面（81文字。左上から右へ、"." は空き）。scripts/generate-number-place.mjs で作った。手で書き換えない。
// どれも手筋だけで解け（答えは1つ）、その★の手筋が必要なことを確かめてある
export const PUZZLES: Record<1 | 2 | 3 | 4 | 5, string[]> = {
${body}
};
`,
);
console.log(`${OUT} に書き出しました`);
