// スパッと斬りの調整用の値。長さは画面の幅を 300 とした単位、時間は秒

// 画面の大きさ（縦長 3:4）
export const FIELD_WIDTH = 300;
export const FIELD_HEIGHT = 400;

// ライフ（落とす・爆弾を切るたびに 1 減り、0 で終わり）
export const LIVES = 3;

// 野菜の重さ（落ちる加速度）。投げ上げる速さは、届く高さから決める
export const GRAVITY = 520;
// 時間がたつと、動き全体がこの倍率まで速くなる（SPEED_UP_SECONDS 秒かけて）
export const SPEED_MAX = 1.35;
export const SPEED_UP_SECONDS = 120;
// 投げ上げた物が届く高さ（画面の上からの位置。小さいほど高い）
export const APEX_MIN = 50;
export const APEX_MAX = 190;
// 野菜・爆弾の半径
export const ITEM_RADIUS = 20;
export const BOMB_RADIUS = 17;

// 投げ上げる間隔（秒）: はじめ → 最短。DIFFICULTY_SECONDS 秒かけて最短になる
export const WAVE_INTERVAL_START = 1.5;
export const WAVE_INTERVAL_MIN = 0.85;
// 1回に投げ上げる数: はじめは 1〜3 個、DIFFICULTY_SECONDS 秒で最大 WAVE_COUNT_MAX 個
export const WAVE_COUNT_START = 3;
export const WAVE_COUNT_MAX = 5;
// 爆弾: この秒数から混ざり、1個ごとに爆弾になる割合が BOMB_RATE_START → BOMB_RATE_MAX に増える
export const BOMB_FROM = 8;
export const BOMB_RATE_START = 0.08;
export const BOMB_RATE_MAX = 0.22;
// 難しさが最大になるまでの秒数
export const DIFFICULTY_SECONDS = 90;
// 同じ回に投げる物を、この秒数ずつずらして出す
export const WAVE_STAGGER = 0.12;

// 指の速さがこれ以上のとき（単位 / 秒）だけ切れる。ゆっくりなぞったり、押しただけでは切れない
export const MIN_SLICE_SPEED = 220;

// 1個の点
export const POINTS_PER_CUT = 10;
// 連斬り: 前に切ってからこの秒数以内に切ると続けて数える。COMBO_MIN 個以上で、個数 × COMBO_BONUS 点のボーナス
export const COMBO_WINDOW = 0.25;
export const COMBO_MIN = 3;
export const COMBO_BONUS = 10;

// 指の軌跡を残す時間
export const TRAIL_LIFE = 0.16;
// ライフが 0 になってから結果を出すまでの時間（ms）
export const GAME_OVER_DELAY_MS = 1400;
