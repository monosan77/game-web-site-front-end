// ドロップコンボの調整できる値

// 盤面の大きさ
export const ROWS = 6;
export const COLS = 6;

// ドロップの色と、色ごとの印（色の見分けが苦手な人も区別できるように）。印は DropView で lucide のアイコンにする
export const DROP_COLORS = ["#ef4444", "#fbbf24", "#10b981", "#0ea5e9", "#8b5cf6"] as const;
export const DROP_COLOR_NAMES = ["赤", "黄", "緑", "青", "紫"] as const;

// 制限時間（秒）。消える・落ちる演出の間は止める
export const TIME_LIMIT = 90;
// 1回の操作の時間（秒）。つかんだドロップを最初に動かしたときから数える
export const MOVE_LIMIT = 10;
// つかんだドロップは、指がマスの真ん中からこの距離（1マスの大きさに対する割合）より内側に入ったときだけ、そのマスと入れ替える。
// 小さくするほど、マスの角をかすめただけでは入れ替わらない（ななめに動かすときの誤操作が減る）が、反応は鈍くなる
export const DRAG_HIT_RADIUS = 0.42;
// 残りがこれ以下になったら赤くして急がせる（秒）
export const TIME_WARNING = 10;
export const MOVE_WARNING = 3;

// 点数: 1回の操作の点 =（消した数 × POINTS_PER_DROP ＋ 形のボーナス）×（1 ＋ COMBO_STEP ×（コンボ数 − 1））
export const POINTS_PER_DROP = 10;
export const COMBO_STEP = 0.25;
// 時間切れのときに入るボーナス = 最大コンボ数 × MAX_COMBO_BONUS
export const MAX_COMBO_BONUS = 300;

// 形のボーナス。1つのかたまりには、いちばん高いものを1つだけ付ける
export const SHAPES = {
  square: { label: "3×3", bonus: 500 },
  cross: { label: "十字", bonus: 300 },
  l: { label: "L字", bonus: 150 },
  t: { label: "T字", bonus: 150 },
  line: { label: "5個一列", bonus: 100 },
  four: { label: "4個", bonus: 20 },
} as const;
export type ShapeKind = keyof typeof SHAPES;

// 演出の時間（ms）。かたまりを1つずつ消し（コンボを数える）、全部消えたら落とす
export const CLEAR_STEP_MS = 300;
export const FALL_MS = 320;

// コンボの段階。コンボが増えるほど、消えるときの演出（飛び散る粒・盤面の光と揺れ・文字）を強くする
// COMBO_TIERS[i] コンボ以上で段階 i+1
export const COMBO_TIERS = [3, 5, 7, 10];
// 段階ごとのかけ声（段階 2 以上で、1回の操作の点の下に出す）
export const COMBO_CHEERS = ["", "", "ナイス！", "すごい！", "さいこう！"];
// 段階ごとの色（コンボ数の文字・盤面の光）
export const TIER_COLORS = ["#fbbf24", "#fbbf24", "#fb923c", "#f43f5e", "#d946ef"];
// 最大コンボのボーナスを読めるよう、結果を出すまで少し長めに待つ
export const GAME_OVER_DELAY_MS = 2400;
