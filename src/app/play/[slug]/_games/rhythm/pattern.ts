// リズムゲームのフレーズ（1小節分の音の並び）の作り方（React に依存しない純粋関数）。
// でたらめな位置ではなく、1拍分の形を4つ並べて作る（手拍子でまねしやすく、先を読みやすい）

// 1小節を 16 に分けた位置（16分音符）
export const SLOTS = 16;

// 1小節の中の位置（0〜15）と、たたくパッド（0: ドン / 1: カッ）
export type Pad = 0 | 1;
export type Note = { slot: number; pad: Pad };

export type PatternConfig = {
  // 使うパッドの数
  pads: 1 | 2;
  // 1拍の中の刻み（4: 4分音符まで / 2: 8分音符まで）。sixteenthBeats 拍までは 16分音符の形（タカタ・タタカ）も使う
  step: 4 | 2;
  sixteenthBeats: number;
  minNotes: number;
  maxNotes: number;
  // 1拍目の頭に必ず音を置く（どこから始まるか分かりやすい）
  anchor: boolean;
};

// 1拍分のリズムの形（拍の中の 16分音符の位置 0〜3）。でたらめな位置ではなく、
// 「タン」「タタ」「ンタ（裏拍）」「タカタ」「タタカ」のような、手拍子でまねしやすい形だけを組み合わせる
type Cell = readonly number[];
const REST: Cell = [];
const QUARTER: Cell = [0];
const EIGHTHS: Cell = [0, 2];
const OFFBEAT: Cell = [2];
const SIXTEENTHS: Cell[] = [
  [0, 1, 2],
  [0, 2, 3],
];

function pickCell(config: PatternConfig, beat: number, sixteenthsLeft: number, random: () => number): Cell {
  if (sixteenthsLeft > 0 && random() < 0.18) return SIXTEENTHS[Math.floor(random() * SIXTEENTHS.length)];
  const r = random();
  if (config.step === 4) return r < 0.7 || (beat === 0 && config.anchor) ? QUARTER : REST;
  if (beat === 0 && config.anchor) return r < 0.55 ? QUARTER : EIGHTHS;
  if (r < 0.35) return QUARTER;
  if (r < 0.65) return EIGHTHS;
  if (r < 0.8) return OFFBEAT;
  return REST;
}

// フレーズを作る。2つのパッドを使うときは、必ず両方を入れる。前と同じフレーズは出さない
export function createCellPattern(
  config: PatternConfig,
  previous: Note[] | null,
  random: () => number = Math.random,
): Note[] {
  for (;;) {
    const notes: Note[] = [];
    let sixteenthsLeft = config.sixteenthBeats;
    for (let beat = 0; beat < SLOTS / 4; beat++) {
      const cell = pickCell(config, beat, sixteenthsLeft, random);
      if (cell.length >= 3) sixteenthsLeft--;
      // パッドは1拍の中ではそろえる（「ドンドン」「カッカッ」）。8分の2つは「ドンカッ」になることもある
      const pad = (config.pads === 2 && random() < 0.45 ? 1 : 0) as Pad;
      const mixed = config.pads === 2 && cell === EIGHTHS && random() < 0.35;
      cell.forEach((position, i) => {
        notes.push({ slot: beat * 4 + position, pad: mixed && i === 1 ? ((1 - pad) as Pad) : pad });
      });
    }
    if (notes.length < config.minNotes || notes.length > config.maxNotes) continue;
    if (config.pads === 2 && new Set(notes.map((note) => note.pad)).size < 2) continue;
    if (previous && samePattern(previous, notes)) continue;
    return notes;
  }
}

export function samePattern(a: Note[], b: Note[]): boolean {
  return a.length === b.length && a.every((note, i) => note.slot === b[i].slot && note.pad === b[i].pad);
}
