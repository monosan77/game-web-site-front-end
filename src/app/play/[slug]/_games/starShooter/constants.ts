// 画面の論理サイズ（縦長 3:4）。描画時に Canvas の幅に合わせて拡大縮小する
export const FIELD_WIDTH = 360;
export const FIELD_HEIGHT = 480;

// タブ復帰時などにフレーム間隔が空いても、まとめて進みすぎないようにする上限（秒）
export const MAX_FRAME_DELTA = 0.05;

// 自機: 指・マウスの位置に追いつく最大の速さと、キーボードで動かす速さ（px/s）
export const PLAYER_FOLLOW_SPEED = 900;
export const KEYBOARD_SPEED = 240;
// スマホで、指を動かした距離に対して自機が動く倍率
export const TOUCH_SENSITIVITY = 1.3;
// 自機の当たり判定の半径（見た目より小さくして、弾の間をすり抜けられるようにする）
export const PLAYER_HITBOX = 3.5;
// 自機が動ける範囲（上端は画面の高さに対する割合）と、画面の端からの余白
export const PLAYER_TOP_RATIO = 0.3;
export const PLAYER_MARGIN = 16;
export const PLAYER_START_Y = FIELD_HEIGHT - 64;

// レーザー（ビーム）: 太さ（px）、1秒あたりのダメージ、持っている間の自機の速さの倍率
export const BEAM_WIDTH = 18;
export const BEAM_DPS = 32;
export const BEAM_MOVE_RATE = 0.6;

// 自機の弾の当たり判定の半径と、ホーミング弾が向きを変える速さ（ラジアン/秒）
export const BULLET_RADIUS = 3;
export const HOMING_TURN_RATE = 7;

// ライフ（上限）と、やられたあとの無敵時間（秒）
export const LIVES = 3;
export const INVINCIBLE_TIME = 2;
// ボスを倒すとライフが1回復する。満タンのときは代わりにこの点
export const LIFE_BONUS_POINTS = 2000;

// 敵の弾の大きさ（半径）。小さい弾は速く、大きい弾は遅い
export const SMALL_BULLET_RADIUS = 4;
export const LARGE_BULLET_RADIUS = 7;

// アイテム: 落ちる速さ（px/s）、取れる距離、今と同じ武器（持っているバリア）を取ったときの点。
// アイテムの種類と出やすさは items.ts
export const ITEM_SPEED = 55;
export const ITEM_PICK_RADIUS = 26;
export const ITEM_BONUS_POINTS = 1000;
// バリアが攻撃を防いだあとの無敵時間（秒）
export const BARRIER_INVINCIBLE_TIME = 1;

// 得点: ボス撃破、ステージクリア、そのステージでやられなかったときのボーナス
export const BOSS_POINTS = 5000;
export const STAGE_CLEAR_POINTS = 2000;
export const NO_MISS_POINTS = 3000;

// ボス: 雑魚が出終わってから出てくるまで（秒）、画面に入ってくる時間（秒。この間は弾が当たらない）、止まる高さ。
// ボスごとの動きと攻撃は bosses.ts
export const BOSS_ENTRY_DELAY = 2;
export const BOSS_ENTRY_TIME = 2.2;
export const BOSS_Y = 96;

// ボスを倒してから次のステージが始まるまで（秒）
export const CLEAR_INTERVAL = 2.8;
// やられてからリザルトを出すまで（ms）
export const GAME_OVER_DELAY_MS = 1400;

// エンドレス（固定ステージのあと）で1面ごとに上げる、敵の速さ・硬さ・撃つ頻度と、その上限
export const ENDLESS_SPEED_STEP = 0.05;
export const ENDLESS_SPEED_MAX = 1.5;
export const ENDLESS_HP_STEP = 0.1;
export const ENDLESS_HP_MAX = 2;
export const ENDLESS_FIRE_STEP = 0.08;
export const ENDLESS_FIRE_MAX = 2;
// エンドレスで1面ごとに詰める、敵の並びの間隔の割合と、その下限（0.6 なら敵の数は約1.7倍）
export const ENDLESS_DENSITY_STEP = 0.04;
export const ENDLESS_DENSITY_MIN = 0.6;

// 配色（Tailwind の色に合わせる）
export const COLORS = {
  backgroundTop: "#0b1120",
  backgroundBottom: "#1e293b",
  star: "#e2e8f0",
  player: "#38bdf8",
  playerCockpit: "#f8fafc",
  playerFlame: "#fbbf24",
  hitbox: "#ffffff",
  enemyBullet: "#f472b6",
  enemyBulletLarge: "#fb923c",
  enemyBulletCore: "#ffffff",
  carrierGlow: "#facc15",
  itemText: "#ffffff",
  bossBar: "#f43f5e",
  laser: "#fb7185",
  laserWarn: "#fda4af",
  bossBarBack: "rgba(255, 255, 255, 0.15)",
  hitFlash: "#ffffff",
  popup: "#ffffff",
  popupBig: "#fde047",
  life: "#fb7185",
};
