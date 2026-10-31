// 得点: 置いたブロック1マスごとの点
export const CELL_POINTS = 10;
// 得点: ライン消し。この値 × 同時に消したライン数² × コンボ（1本 100点、2本 400点、3本 900点）
export const LINE_POINTS = 100;
// 盤面のブロックをすべて消したときのボーナス
export const ALL_CLEAR_BONUS = 3000;
// この手数続けてラインを消せなかったら、コンボが切れる
export const COMBO_KEEP_MOVES = 3;

// 序盤に大きいピース（5マスの直線・3×3 など）を出にくくする期間（置いたピースの数）と、最初の出やすさの倍率。
// 期間の間に倍率が 1 まで上がっていく
export const LARGE_RAMP_PLACEMENTS = 9;
export const LARGE_START_RATE = 0.3;
// 配った3つがどれも置けないとき、配り直す回数。それでもだめなら1つを置ける形に差し替える
export const DEAL_RETRIES = 10;

// スマホでドラッグしたとき、ピースを指からどれだけ上に浮かせるか（px）
export const TOUCH_LIFT_PX = 72;
// 置ける場所がなくなってから、リザルトを出すまで（ms）。最後の盤面を見せる
export const GAME_OVER_DELAY_MS = 900;

// ラインが消えるとき、1マスから飛び散る破片の数と、飛ぶ距離（マスの大きさに対する倍率）
export const SHARDS_PER_CELL = 3;
export const SHARD_DISTANCE = 1.6;
// 消えるマスを、左上から順にずらして消す（ms）
export const CLEAR_STAGGER_MS = 18;

// コンボ中に盤面の外側に出す枠（コンボ 1・2・3 以上）。続くほど強く光る
export const COMBO_FRAME_STYLES = [
  "border-2 border-amber-300",
  "border-4 border-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.6)]",
  "border-4 border-orange-400 shadow-[0_0_28px_rgba(249,115,22,0.8)] animate-combo-glow motion-reduce:animate-none",
];

// ブロックの配色（pieces.ts の color の番号）
export const BLOCK_STYLES = [
  "bg-amber-400 shadow-[inset_0_-3px_0_rgba(180,83,9,0.35)]",
  "bg-orange-500 shadow-[inset_0_-3px_0_rgba(154,52,18,0.35)]",
  "bg-rose-500 shadow-[inset_0_-3px_0_rgba(159,18,57,0.35)]",
  "bg-sky-500 shadow-[inset_0_-3px_0_rgba(7,89,133,0.35)]",
  "bg-blue-600 shadow-[inset_0_-3px_0_rgba(30,58,138,0.4)]",
  "bg-emerald-500 shadow-[inset_0_-3px_0_rgba(6,95,70,0.35)]",
  "bg-violet-500 shadow-[inset_0_-3px_0_rgba(76,29,149,0.35)]",
];
