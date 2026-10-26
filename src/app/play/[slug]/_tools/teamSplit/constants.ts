// メンバーの人数の上限と、1人の名前の最大文字数
export const MAX_MEMBERS = 50;
export const MAX_NAME_LENGTH = 20;
// 分けるのに必要な最低人数
export const MIN_MEMBERS = 2;

// チーム数・1チームの人数として選べる範囲
export const TEAM_COUNT_RANGE = { min: 2, max: 10 };
export const TEAM_SIZE_RANGE = { min: 1, max: 25 };

// 結果を1人ずつ配る演出: 全体の長さの上限と、1人あたりの間隔の上限（ms）
export const REVEAL_TOTAL_MS = 2000;
export const REVEAL_MAX_INTERVAL_MS = 150;

// チームの名前と色（Tailwind の 400〜500）
export const TEAM_NAMES = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
export const TEAM_COLORS = [
  "#f87171", // red-400
  "#60a5fa", // blue-400
  "#4ade80", // green-400
  "#facc15", // yellow-400
  "#a78bfa", // violet-400
  "#fb923c", // orange-400
  "#2dd4bf", // teal-400
  "#f472b6", // pink-400
  "#94a3b8", // slate-400
  "#a3e635", // lime-400
];

// くじ引き（回し引き）で選べる人数
export const PEOPLE_RANGE = { min: 2, max: 50 };
// くじの結果を出してから、次へ進めるようになるまで（ms）。連打で見る前に隠れないようにする
export const DRAW_GUARD_MS = 600;

export const STORAGE_KEY = "playhub:team-split:settings";
export const DRAW_STORAGE_KEY = "playhub:team-split:draw";
export const TAB_STORAGE_KEY = "playhub:team-split:tab";
