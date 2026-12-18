// おりょうりリズムの調整できる値

// 失敗できるお皿の数（この数だけ失敗すると閉店）
export const LIVES = 3;

// 1皿の流れ: 注文（1小節。カウントも兼ねる）→ 調理（4つの作業 × 2小節）→ 完成（1小節）
export const STEPS_PER_DISH = 4;
export const BARS_PER_STEP = 2;

// 速さ（皿ごとに上がる）
export const BPM_START = 92;
export const BPM_STEP = 6;
export const BPM_MAX = 150;

// 音（輪）が出てから合図まで（拍）
export const LEAD_BEATS = 2;
// レシピ譜の左右の余白（拍）。右の余白に次の作業の最初を先に出し、
// 今の作業が終わるこの拍数前に次の作業へめくる（めくったあとも、残りの音は左の余白に見える）
export const SHEET_MARGIN_BEATS = 2;

// 1つの判定の点（PERFECT / GREAT）。長押しは「押す」と「離す」で2つ
export const PERFECT_POINTS = 100;
export const GREAT_POINTS = 50;
// 連打の1回の点（目標の回数まで）と、目標に届いたときの点
export const MASH_TAP_POINTS = 10;

// 判定の幅より外でも、これより近ければその音を MISS にする（でたらめに連打しても当たらないように）
export const BAD_WINDOW = 0.2;

// お皿の評価（できばえ = 取れた判定の割合）。bonus は「皿の番号（BONUS_DISH_CAP まで）×」の点。これより下は失敗
export const RATINGS = [
  { min: 0.9, name: "大満足", bonus: 300 },
  { min: 0.7, name: "満足", bonus: 150 },
  { min: 0.5, name: "まあまあ", bonus: 50 },
] as const;
export const FAILED_RATING = "失敗";
// ボーナスの「皿の番号」はここで止める（点が際限なく大きくならないように）
export const BONUS_DISH_CAP = 50;

export const FLASH_MS = 300;
export const GAME_OVER_DELAY_MS = 3000;

// たたくキー（スペースは一時停止なので使わない）
export const KEYS = ["f", "j", "F", "J"] as const;
