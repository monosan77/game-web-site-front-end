// ステージごとのブロックの並び。1文字が1ブロック（横10列）
//   "." 空き / "1" 通常 / "2" 硬い（2回当てると壊れる） / "B" 爆弾（周り8マスも壊す） / "#" 壁（壊せない）
//   アイテム入りの通常ブロック: "M" マルチボール / "W" ワイド / "P" 貫通
// アイテムや爆弾の位置はここで決める（ランダムにしない）。全員が同じ条件で遊べるので、ランキングが公平になる。
// 序盤は短く（20個前後）、ステージが進むごとにブロックを増やす（後半は40〜50個）。
// アイテムはブロックの2〜3割にし、最初に当たる下の列にも必ず置く
export type StageDefinition = {
  name: string;
  rows: string[];
};

// 用意した面。これより先（13面目以降）は generateRandomRows で毎回ランダムに作る
export const STAGES: StageDefinition[] = [
  {
    name: "はじまり",
    rows: ["1M11W11P11", "11W1111M11"],
  },
  {
    name: "ばくだん",
    rows: ["1B1W11P1B1", "1W1M11M1W1"],
  },
  {
    name: "ピラミッド",
    rows: ["...2222...", "..1M11W1..", ".1PB11BM1.", "1W1111P1M1"],
  },
  {
    name: "しましま",
    rows: ["2222222222", "1M111111W1", "..........", "1W1M1P1W1M"],
  },
  {
    name: "とりで",
    // 下の壁のすき間を通してボールを中へ入れる
    rows: ["111P11W111", "1M11W11P1M", "2W222222M2", "#...##...#"],
  },
  {
    name: "まんなか",
    rows: ["B1W1BB1W1B", "11111P1111", "..1M11P1..", ".12MP2W21."],
  },
  {
    name: "ダイヤ",
    rows: ["....MW....", "...1BB1...", "..122221..", ".1P2222P1.", "1111WW1111", "..1M11W1..", "...1PP1..."],
  },
  {
    name: "はしら",
    // 壁の柱で区切られた3つの部屋
    rows: ["111#11#111", "1M1#22#1W1", "1W1#11#1P1", "1P1#BB#1M1", "111#WP#111"],
  },
  {
    name: "れんさ",
    // 爆弾の市松模様。1つ当てると一気に連鎖する。いちばん上の硬い列は連鎖が届かない
    rows: ["2M22W22P2M", "1111111111", "B1B1B1B1B1", "1B1B1B1B1B", "W1M1P1M1W1"],
  },
  {
    name: "はしご",
    rows: ["2.2.2.2.2.", "1M1W1P1M1W", ".2.2.2.2.2", "11B1111B11", "2.2.2.2.2.", "1W11P11M1P"],
  },
  {
    name: "スマイル",
    rows: [".11....11.", ".1M....W1.", ".11....11.", "..........", "1P111111M1", ".11M11W11.", "..1W11P1.."],
  },
  {
    name: "フィナーレ",
    rows: ["2222222222", "1B1M11W1B1", "11P1111W11", "1P1W11M1P1", "1M1P11W1M1"],
  },
];

export const RANDOM_STAGE_NAME = "ランダム";

// ランダムな面の作り方（ブロックの数は最大の 5列 × 10）
const RANDOM_ROWS = 5;
const RANDOM_COLUMNS = 10;
// 1マスの種類の確率（残りは通常ブロック）。いちばん上の列は硬いブロックを多めにする
const RANDOM_BOMB_RATE = 0.08;
const RANDOM_HARD_RATE = 0.15;
const RANDOM_TOP_HARD_RATE = 0.5;
// 通常ブロックのうち、アイテム入りにする確率
const RANDOM_ITEM_RATE = 0.4;
const ITEM_CHARS = ["M", "W", "P"];

// 13面目以降の並びをランダムに作る。左右対称にし（完全なランダムだと雑然とするため）、壁は入れない。
// 序盤からアイテムを取れるよう、いちばん下の列には必ずアイテムを置く
export function generateRandomRows(random: () => number): string[] {
  const half = RANDOM_COLUMNS / 2;
  const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)];

  const halves = Array.from({ length: RANDOM_ROWS }, (_, row) =>
    Array.from({ length: half }, () => {
      const r = random();
      if (row === 0) {
        return r < RANDOM_TOP_HARD_RATE ? "2" : "1";
      }
      if (r < RANDOM_BOMB_RATE) {
        return "B";
      }
      if (r < RANDOM_BOMB_RATE + RANDOM_HARD_RATE) {
        return "2";
      }
      return random() < RANDOM_ITEM_RATE ? pick(ITEM_CHARS) : "1";
    }),
  );

  const bottom = halves[RANDOM_ROWS - 1];
  if (!bottom.some((cell) => ITEM_CHARS.includes(cell))) {
    bottom[Math.floor(random() * half)] = pick(ITEM_CHARS);
  }

  return halves.map((cells) => [...cells, ...[...cells].reverse()].join(""));
}
