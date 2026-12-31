export type TowerKind = "archer" | "cannon" | "ice" | "magic";
export type Branch = "a" | "b";

export type TowerStats = {
  damage: number;
  // 次に攻撃するまでの時間（秒）
  cooldown: number;
  // 届く距離（マス）
  range: number;
  // まとめて当たる広さ（マス）
  splash?: number;
  // 遅くする割合（0.4 なら4割遅くなる）と、続く時間（秒）
  slow?: number;
  slowTime?: number;
  // 気絶させる時間（秒）
  stun?: number;
  // 当てた敵が受けるダメージの増える割合
  weaken?: number;
  // 同じ敵を撃ち続けたとき、1発ごとに増える割合と上限
  ramp?: number;
  rampMax?: number;
  // よろいを溶かす時間（秒）
  melt?: number;
  // 弾を撃たず、届く範囲の敵全部に当てる
  aura?: boolean;
};

type Evolution = { name: string; text: string; stats: TowerStats };

export type TowerType = {
  name: string;
  // 何に強いか（短く）
  role: string;
  text: string;
  cost: number;
  color: string;
  // 空の敵を狙えるか
  air: boolean;
  // よろいで弱まるか
  physical: boolean;
  levels: readonly [TowerStats, TowerStats, TowerStats];
  evolutions: Record<Branch, Evolution>;
};

export const TOWER_KINDS: readonly TowerKind[] = ["archer", "cannon", "ice", "magic"];

export const TOWERS: Record<TowerKind, TowerType> = {
  archer: {
    name: "弓の砦",
    role: "速い・空もOK",
    text: "すばやく1体ずつ撃つ。空の敵にも届く。よろいには弱い",
    cost: 50,
    color: "#16a34a",
    air: true,
    physical: true,
    levels: [
      { damage: 10, cooldown: 0.85, range: 2.4 },
      { damage: 17, cooldown: 0.8, range: 2.55 },
      { damage: 26, cooldown: 0.75, range: 2.65 },
    ],
    evolutions: {
      a: {
        name: "連射の砦",
        text: "目にも止まらぬ速さで撃ち続ける",
        stats: { damage: 14, cooldown: 0.27, range: 2.7 },
      },
      b: {
        name: "狙撃の砦",
        text: "とても遠くの敵に、重い一撃",
        stats: { damage: 100, cooldown: 1.9, range: 4.2 },
      },
    },
  },
  cannon: {
    name: "大砲の砦",
    role: "まとめて攻撃",
    text: "着弾したまわりの敵にまとめて当たる。空の敵は狙えない",
    cost: 80,
    color: "#ea580c",
    air: false,
    physical: true,
    levels: [
      { damage: 25, cooldown: 1.8, range: 2.2, splash: 0.85 },
      { damage: 43, cooldown: 1.75, range: 2.3, splash: 0.9 },
      { damage: 70, cooldown: 1.7, range: 2.4, splash: 1 },
    ],
    evolutions: {
      a: {
        name: "巨大砲の砦",
        text: "とても広い爆発で、大群を吹き飛ばす",
        stats: { damage: 130, cooldown: 1.8, range: 2.6, splash: 1.5 },
      },
      b: {
        name: "雷鳴砲の砦",
        text: "当たった敵を少しの間、気絶させる",
        stats: { damage: 95, cooldown: 1.7, range: 2.5, splash: 1.1, stun: 0.7 },
      },
    },
  },
  ice: {
    name: "氷の砦",
    role: "敵を遅くする",
    text: "当たった敵とまわりの敵を遅くする。ほかの砦のとなりに置くと強い",
    cost: 60,
    color: "#0284c7",
    air: true,
    physical: false,
    levels: [
      { damage: 4, cooldown: 1.3, range: 2.1, splash: 0.6, slow: 0.35, slowTime: 1.6 },
      { damage: 7, cooldown: 1.2, range: 2.25, splash: 0.7, slow: 0.42, slowTime: 1.8 },
      { damage: 12, cooldown: 1.1, range: 2.4, splash: 0.8, slow: 0.48, slowTime: 2 },
    ],
    evolutions: {
      a: {
        name: "吹雪の砦",
        text: "届く範囲の敵を、全部まとめて凍えさせる",
        stats: { damage: 14, cooldown: 0.9, range: 2.4, slow: 0.55, slowTime: 1.4, aura: true },
      },
      b: {
        name: "氷結の砦",
        text: "当てた敵が受けるダメージを3割増やす",
        stats: { damage: 20, cooldown: 1, range: 2.6, splash: 0.9, slow: 0.5, slowTime: 2.2, weaken: 0.3 },
      },
    },
  },
  magic: {
    name: "魔法の砦",
    role: "よろいに強い",
    text: "よろいを無視して大きなダメージ。空の敵にも届く。値段は高め",
    cost: 115,
    color: "#7c3aed",
    air: true,
    physical: false,
    levels: [
      { damage: 31, cooldown: 1.5, range: 2.4 },
      { damage: 53, cooldown: 1.45, range: 2.5 },
      { damage: 87, cooldown: 1.4, range: 2.6 },
    ],
    evolutions: {
      a: {
        name: "集中光の砦",
        text: "同じ敵を撃ち続けるほど強くなる。ボスに強い",
        stats: { damage: 30, cooldown: 0.4, range: 2.8, ramp: 0.12, rampMax: 1.8 },
      },
      b: {
        name: "溶解の砦",
        text: "敵のよろいを溶かし、弓や大砲も効くようにする",
        stats: { damage: 140, cooldown: 1.3, range: 2.8, melt: 6 },
      },
    },
  },
};

export const MAX_LEVEL = 3;
// 強くする・進化させるのにかかるお金（建てる値段の何倍か）
const UPGRADE_RATES = [0.8, 1.4] as const;
const EVOLVE_RATE = 2.4;

export const upgradeCost = (kind: TowerKind, level: number) =>
  Math.round((TOWERS[kind].cost * UPGRADE_RATES[level - 1]) / 5) * 5;
export const evolveCost = (kind: TowerKind) => Math.round((TOWERS[kind].cost * EVOLVE_RATE) / 5) * 5;

export const towerStats = (kind: TowerKind, level: number, branch: Branch | null): TowerStats =>
  branch ? TOWERS[kind].evolutions[branch].stats : TOWERS[kind].levels[level - 1];
export const towerName = (kind: TowerKind, branch: Branch | null) =>
  branch ? TOWERS[kind].evolutions[branch].name : TOWERS[kind].name;
