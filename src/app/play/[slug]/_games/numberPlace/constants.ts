import type { Level } from "@/app/play/[slug]/_games/numberPlace/logic";

export type LevelInfo = {
  level: Level;
  name: string;
  description: string;
  // タイムの点が 0 になる秒数（間違いの足し分を含む）。この秒数で解いても★の点は入る
  targetSeconds: number;
};

// ★ごとの名前と、使う手筋の説明（scripts/generate-number-place.mjs の★と合わせる）
export const LEVELS: LevelInfo[] = [
  { level: 1, name: "かんたん", description: "入る数字が1つに決まるマスを探す", targetSeconds: 900 },
  {
    level: 2,
    name: "ふつう",
    description: "その行・列・ブロックで、そこにしか入らない数字を探す",
    targetSeconds: 1200,
  },
  { level: 3, name: "むずかしい", description: "候補をしぼる手筋（ペアなど）が必要", targetSeconds: 1800 },
  { level: 4, name: "とてもむずかしい", description: "3つ組や X-Wing が必要", targetSeconds: 2700 },
  { level: 5, name: "達人", description: "ソードフィッシュや XY-Wing が必要", targetSeconds: 3600 },
];

export const levelInfo = (level: Level): LevelInfo => LEVELS[level - 1];

// ★1つあたりの点。★の数ごとに点の範囲を分け、上の★を解いた人は必ず上の順位になる
export const LEVEL_POINTS = 10000;
// タイムの点の最大（★1つ分の点より小さくする）
export const MAX_TIME_POINTS = 9999;
// 間違い1回で足す秒数
export const MISTAKE_PENALTY_SECONDS = 30;

// クリアしてから結果を出すまで
export const CLEAR_DELAY_MS = 1600;

export const DEFAULT_LEVEL: Level = 1;
export const LEVEL_STORAGE_KEY = "playhub:number-place:level";
