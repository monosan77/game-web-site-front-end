// 項目の数の範囲
export const MIN_ITEMS = 2;
export const MAX_ITEMS = 30;
// 1つの項目に入力できる最大文字数
export const MAX_LABEL_LENGTH = 30;
// 盤面に表示する項目名の最大文字数（長い項目は … で省略。結果には全部出す）
export const LABEL_MAX_CHARS = 8;

// 回転: かける時間（ms）と、止まるまでに回る最低の回数
export const SPIN_DURATION_MS = 4500;
export const MIN_TURNS = 5;
export const EXTRA_TURNS = 2;
// 止まる位置を、項目の境目からこの割合だけ離す（境目ギリギリで止まらないように）
export const EDGE_MARGIN = 0.15;

// 盤面の上に出す結果カードを、自動で消すまでの時間（ms）
export const RESULT_CARD_MS = 3000;

// 履歴に残す数
export const HISTORY_SIZE = 10;

export const PRESETS: { label: string; items: string[] }[] = [
  { label: "はい / いいえ", items: ["はい", "いいえ"] },
  { label: "1〜6", items: ["1", "2", "3", "4", "5", "6"] },
  { label: "グー・チョキ・パー", items: ["グー", "チョキ", "パー"] },
  { label: "ランチ", items: ["和食", "中華", "イタリアン", "カレー", "ラーメン", "ハンバーガー"] },
];

export const DEFAULT_ITEMS = PRESETS[3].items;

// 項目の色（Tailwind の 400 前後。隣どうしが同じ色にならないよう順に使う）
export const SEGMENT_COLORS = [
  "#f87171", // red-400
  "#fb923c", // orange-400
  "#facc15", // yellow-400
  "#4ade80", // green-400
  "#2dd4bf", // teal-400
  "#60a5fa", // blue-400
  "#a78bfa", // violet-400
  "#f472b6", // pink-400
];

export const STORAGE_KEYS = {
  settings: "playhub:roulette:settings",
  history: "playhub:roulette:history",
};
