// 自機の武器。金色の敵が落とすアイテムを取ると切り替わる（強さは上がらず、種類が変わるだけ）

export type WeaponId = "straight" | "wide" | "side" | "laser" | "homing";

export type PlayerBullet = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  // 近くの敵へ向きを変えながら飛ぶ
  homing: boolean;
  // 消えるまでの残り時間（秒）。射程の短い弾だけ有限
  ttl: number;
};

export type Weapon = {
  label: string;
  // アイテムと画面の表示に使う1文字
  symbol: string;
  color: string;
  // 撃つ間隔（秒）
  interval: number;
  // 弾を撃たず、自機の前に太いビームを出し続ける（太さ・ダメージは constants.ts の BEAM_*）
  beam?: boolean;
  // 自機の位置から撃つ弾
  fire: (x: number, y: number) => PlayerBullet[];
};

const UP = -Math.PI / 2;

// ワイドの弾が消えるまでの時間（秒）。速さ 640px/s で約 270px 飛ぶ
const WIDE_TTL = 0.42;
// サイドの左右の弾の向き（真上からの角度。ラジアン）
const SIDE_ANGLE = 1.1;

type BulletOptions = { homing?: boolean; ttl?: number };

function bullet(
  x: number,
  y: number,
  angle: number,
  speed: number,
  damage: number,
  { homing = false, ttl = Infinity }: BulletOptions = {},
): PlayerBullet {
  return { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, damage, homing, ttl };
}

export const WEAPONS: Record<WeaponId, Weapon> = {
  // 前にまとめて撃つ。正面の敵（ボス・大型）を早く倒せるが、横の敵に弱い
  straight: {
    label: "ストレート",
    symbol: "W",
    color: "#38bdf8",
    interval: 0.09,
    fire: (x, y) => [bullet(x - 5, y - 12, UP, 760, 1), bullet(x + 5, y - 12, UP, 760, 1)],
  },
  // 5方向に広げて撃つ。たくさんの雑魚をまとめて倒せるが、射程が短い（上で止まる敵には近づかないと届かない）
  wide: {
    label: "ワイド",
    symbol: "S",
    color: "#4ade80",
    interval: 0.11,
    fire: (x, y) =>
      [-0.36, -0.18, 0, 0.18, 0.36].map((offset) => bullet(x, y - 12, UP + offset, 640, 1, { ttl: WIDE_TTL })),
  },
  // 正面2発と左右の斜めに撃つ。横から入ってくる敵にも強いが、正面はストレートより少し弱い
  side: {
    label: "サイド",
    symbol: "T",
    color: "#2dd4bf",
    interval: 0.1,
    fire: (x, y) => [
      bullet(x - 5, y - 12, UP, 760, 1),
      bullet(x + 5, y - 12, UP, 760, 1),
      bullet(x - 6, y - 4, UP - SIDE_ANGLE, 620, 1),
      bullet(x + 6, y - 4, UP + SIDE_ANGLE, 620, 1),
    ],
  },
  // 自機の前に太いビームを出し続け、触れた敵すべてに大きなダメージを与える（レア）。持っている間は自機の動きが遅くなる
  laser: {
    label: "レーザー",
    symbol: "L",
    color: "#c084fc",
    interval: 1,
    beam: true,
    fire: () => [],
  },
  // 近くの敵を追いかける。どこにいても当たる（レア）
  homing: {
    label: "ホーミング",
    symbol: "H",
    color: "#f472b6",
    interval: 0.1,
    fire: (x, y) => [
      bullet(x - 8, y - 6, UP - 0.5, 420, 1, { homing: true }),
      bullet(x + 8, y - 6, UP + 0.5, 420, 1, { homing: true }),
    ],
  },
};

// 最初の武器
export const START_WEAPON: WeaponId = "straight";
