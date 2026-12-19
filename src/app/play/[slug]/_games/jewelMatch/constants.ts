// 制限時間（秒）と、特殊な宝石を作ったときに増える時間（秒）
export const TIME_LIMIT = 60;
export const TIME_BONUS_PER_SPECIAL = 2;
// 残り時間がこれ以下になったら、時間の表示を赤くして急がせる（秒）
export const TIME_WARNING = 10;

// フィーバー: 宝石をこの数だけ消すとゲージが満タンになり、一定時間「得点の倍率アップ＋補充に特殊な宝石が多く混ざる」状態になる
// 60秒のプレイでフィーバーが2回ほど来る想定（ランダムに打つ自動プレイでの計測）。
// 補充の特殊な宝石（logic.ts の SPAWN_SPECIAL_RATE）とあわせて、爽快感と運によるスコアのばらつきの兼ね合いで決めた
export const FEVER_GAUGE_MAX = 130;
export const FEVER_SECONDS = 8;
export const FEVER_SCORE_MULTIPLIER = 2;
export const FEVER_SPAWN_SPECIAL_RATE = 0.1;

// 特殊な宝石ができたとき・組み合わせを発動したときに出す名前
export const SPECIAL_LABELS = {
  line: "ライン!",
  bomb: "ボム!",
  rainbow: "レインボー!",
} as const;

export const COMBO_LABELS = {
  "line-line": "ダブルライン!",
  "line-bomb": "ビッグクロス!",
  "bomb-bomb": "ビッグボム!",
  "rainbow-line": "レインボーライン!",
  "rainbow-bomb": "レインボーボム!",
  "rainbow-rainbow": "全消し!!",
} as const;

// 演出の時間（ms）。入れ替え → 消える → 落ちる、の順に再生する
export const SWAP_MS = 160;
export const CLEAR_MS = 220;
export const FALL_MS = 260;
export const RESHUFFLE_MS = 600;
// 盤面が弾む・揺れる長さ（ms）
export const IMPACT_MS = 400;
// 消えた宝石1つから飛び散る粒の数
export const SPARKS_PER_GEM = 5;

// 宝石の見た目。色ごとに形も変えて、色の見分けが苦手な人にも区別できるようにする
export const GEM_STYLES = [
  { name: "赤", color: "#ef4444", shape: "circle(48% at 50% 50%)" }, // red-500 丸
  { name: "橙", color: "#f97316", shape: "inset(6% round 22%)" }, // orange-500 四角
  { name: "黄", color: "#eab308", shape: "polygon(50% 2%, 98% 50%, 50% 98%, 2% 50%)" }, // yellow-500 ひし形
  { name: "緑", color: "#22c55e", shape: "polygon(50% 4%, 97% 92%, 3% 92%)" }, // green-500 三角
  { name: "青", color: "#3b82f6", shape: "polygon(25% 5%, 75% 5%, 98% 50%, 75% 95%, 25% 95%, 2% 50%)" }, // blue-500 六角形
  {
    name: "紫",
    color: "#a855f7", // purple-500 星
    shape: "polygon(50% 2%, 62% 36%, 98% 38%, 69% 59%, 79% 95%, 50% 74%, 21% 95%, 31% 59%, 2% 38%, 38% 36%)",
  },
];

export const RAINBOW_BACKGROUND = "conic-gradient(#ef4444, #f97316, #eab308, #22c55e, #3b82f6, #a855f7, #ef4444)";
