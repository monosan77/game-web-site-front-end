// 盤面の大きさ（マス）
export const ROWS = 6;
export const COLS = 6;

// ドットの色（Tailwind の red-500 / amber-400 / emerald-500 / sky-500 / violet-500）。数を減らすと、長くつなぎやすくなる
export const DOT_COLORS = ["#ef4444", "#fbbf24", "#10b981", "#0ea5e9", "#8b5cf6"] as const;
export const DOT_COLOR_NAMES = ["赤", "黄", "緑", "青", "紫"] as const;

// 1回のゲームの手数
export const MOVES = 30;
// 得点: 消したドット1個ごとの点
export const POINTS_PER_DOT = 10;
// 輪にして閉じられる最小の個数（2×2 の四角）
export const LOOP_MIN = 4;

// 消えるドットの演出（ms）。この間は次の操作を受け付けない
export const CLEAR_MS = 220;
// 最後の手を消してから、リザルトを出すまで（ms）
export const GAME_OVER_DELAY_MS = 1400;
