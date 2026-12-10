// タワー積みの調整用の値。長さは画面の幅を 300 とした単位、時間は秒

// 画面の大きさ（縦長 3:4）
export const FIELD_WIDTH = 300;
export const FIELD_HEIGHT = 400;
// 地面の高さ（画面の下から）と、1段の高さ
export const GROUND = 60;
export const BLOCK_HEIGHT = 22;
// 土台（いちばん下のブロック）の幅。ブロックはこれより広くならない
export const BASE_WIDTH = 170;
// いちばん上の段が、画面の下からこの割合の高さに来るようにカメラを上げる
export const CAMERA_TOP_RATIO = 0.55;

// 動くブロックの速さ: はじめ → 1段ごとに増える → 最大
export const SPEED_START = 150;
export const SPEED_PER_FLOOR = 4;
export const SPEED_MAX = 420;
// 風: この段から、速さがゆれる（はじめのゆれ幅 → 1段ごとに増える → 最大）
export const WIND_FROM = 25;
export const WIND_START = 0.12;
export const WIND_PER_FLOOR = 0.005;
export const WIND_MAX = 0.4;
// 風で速さがゆれる速さ（ラジアン / 秒）
export const WIND_FREQUENCY = 2.4;

// ずれがこれ以下なら PERFECT（ぴったり重なったことにする）
export const PERFECT_TOLERANCE = 5;
// PERFECT のたびに幅が戻る量（BASE_WIDTH まで）
export const PERFECT_GROW = 6;

// 1段の点と、PERFECT のボーナス（連続 n 回目で n × PERFECT_BONUS、最大 MAX_PERFECT_CHAIN 回分）
export const FLOOR_POINTS = 10;
export const PERFECT_BONUS = 10;
export const MAX_PERFECT_CHAIN = 5;

// 切れたブロックが落ちる重さ（単位 / 秒²）
export const GRAVITY = 900;
// 外したブロックが落ちてから結果を出すまでの時間（ms）
export const GAME_OVER_DELAY_MS = 1400;
