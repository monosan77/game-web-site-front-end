// キーボード（← → / A D）でパドルを動かす速さ（論理 px / 秒）
// ボールの最高速度（960）でも追いつけるようにする
export const KEYBOARD_PADDLE_SPEED = 800;

// タブ復帰時などにフレーム間隔が空いても、ボールが一気に進まないようにする上限（秒）
export const MAX_FRAME_DELTA = 0.05;

// 演出
export const PARTICLES_PER_BLOCK = 10;
export const PARTICLE_LIFETIME = 0.6;
export const POPUP_LIFETIME = 0.8;
export const SHAKE_DURATION = 0.35;
export const SHAKE_STRENGTH = 8;

// Canvas の配色（Tailwind の色に合わせる）
export const COLORS = {
  background: "#f8fafc", // slate-50
  grid: "#eef2f7",
  paddle: "#2563eb", // primary（blue-600）
  paddleHighlight: "#60a5fa", // blue-400
  ball: "#0f172a", // slate-900
  ballTrail: "rgba(15, 23, 42, 0.12)",
  hard: "#475569", // slate-600
  hardTop: "#64748b", // slate-500
  hardCracked: "#94a3b8", // slate-400
  popup: "#0f172a",
  popupCombo: "#2563eb",
  ballPierce: "#f97316", // orange-500（貫通中）
  ballPierceGlow: "rgba(249, 115, 22, 0.6)",
  bomb: "#1f2937", // gray-800
  bombFuse: "#f59e0b", // amber-500
  bombSpark: "#ef4444", // red-500
  wall: "#334155", // slate-700
  wallStripe: "#475569", // slate-600
  explosion: "rgba(249, 115, 22, 0.55)", // orange-500
  itemIcon: "#ffffff",
};

// アイテムの見た目（落ちてくるカプセルの色・記号、取ったときの表示名）
export const ITEM_STYLES = {
  multi: { color: "#a855f7", symbol: "×3", label: "マルチボール!" }, // purple-500
  wide: { color: "#22c55e", symbol: "↔", label: "ワイド!" }, // green-500
  pierce: { color: "#f97316", symbol: "⚡", label: "貫通!" }, // orange-500
} as const;

// 爆発の広がりの時間（秒）と最大半径（論理 px）
export const EXPLOSION_LIFETIME = 0.4;
export const EXPLOSION_RADIUS = 56;

// 通常ブロックの色。上の行から順に使う（行数が多いときは繰り返す）
export const ROW_COLORS = [
  "#f43f5e", // rose-500
  "#f97316", // orange-500
  "#f59e0b", // amber-500
  "#22c55e", // green-500
  "#06b6d4", // cyan-500
  "#6366f1", // indigo-500
  "#a855f7", // purple-500
];
