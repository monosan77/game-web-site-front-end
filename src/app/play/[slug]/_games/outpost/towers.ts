export type TowerKind = "gun" | "howitzer" | "cooler" | "coil";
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
  // 装甲を溶かす時間（秒）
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
  // 届く範囲の印の色
  color: string;
  // 空の敵を狙えるか
  air: boolean;
  // 装甲で弱まるか
  physical: boolean;
  levels: readonly [TowerStats, TowerStats, TowerStats];
  evolutions: Record<Branch, Evolution>;
};

export const TOWER_KINDS: readonly TowerKind[] = ["gun", "howitzer", "cooler", "coil"];

export const TOWERS: Record<TowerKind, TowerType> = {
  gun: {
    name: "機関砲",
    role: "速い・空もOK",
    text: "すばやく1体ずつ撃つ。空の敵にも届く。装甲には弱い",
    cost: 50,
    color: "#ffce85",
    air: true,
    physical: true,
    levels: [
      { damage: 10, cooldown: 0.85, range: 2.4 },
      { damage: 17, cooldown: 0.8, range: 2.55 },
      { damage: 26, cooldown: 0.75, range: 2.65 },
    ],
    evolutions: {
      a: {
        name: "多銃身砲",
        text: "目にも止まらぬ速さで撃ち続ける",
        stats: { damage: 14, cooldown: 0.27, range: 2.7 },
      },
      b: {
        name: "狙撃砲",
        text: "とても遠くの敵に、重い一撃",
        stats: { damage: 100, cooldown: 1.9, range: 4.2 },
      },
    },
  },
  howitzer: {
    name: "榴弾砲",
    role: "まとめて攻撃",
    text: "着弾したまわりの敵にまとめて当たる。空の敵は狙えない",
    cost: 80,
    color: "#ff9a4a",
    air: false,
    physical: true,
    levels: [
      { damage: 25, cooldown: 1.8, range: 2.2, splash: 0.85 },
      { damage: 43, cooldown: 1.75, range: 2.3, splash: 0.9 },
      { damage: 70, cooldown: 1.7, range: 2.4, splash: 1 },
    ],
    evolutions: {
      a: {
        name: "重榴弾砲",
        text: "とても広い爆発で、大群を吹き飛ばす",
        stats: { damage: 130, cooldown: 1.8, range: 2.6, splash: 1.5 },
      },
      b: {
        name: "衝撃砲",
        text: "当たった敵を少しの間、気絶させる",
        stats: { damage: 95, cooldown: 1.7, range: 2.5, splash: 1.1, stun: 0.7 },
      },
    },
  },
  cooler: {
    name: "冷却塔",
    role: "敵を遅くする",
    text: "当たった敵とまわりの敵を遅くする。ほかの砲台のとなりに置くと強い",
    cost: 60,
    color: "#5cd0ea",
    air: true,
    physical: false,
    levels: [
      { damage: 4, cooldown: 1.3, range: 2.1, splash: 0.6, slow: 0.35, slowTime: 1.6 },
      { damage: 7, cooldown: 1.2, range: 2.25, splash: 0.7, slow: 0.42, slowTime: 1.8 },
      { damage: 12, cooldown: 1.1, range: 2.4, splash: 0.8, slow: 0.48, slowTime: 2 },
    ],
    evolutions: {
      a: {
        name: "冷気放出塔",
        text: "届く範囲の敵を、全部まとめて凍えさせる",
        stats: { damage: 14, cooldown: 0.9, range: 2.4, slow: 0.55, slowTime: 1.4, aura: true },
      },
      b: {
        name: "脆化塔",
        text: "当てた敵が受けるダメージを3割増やす",
        stats: { damage: 20, cooldown: 1, range: 2.6, splash: 0.9, slow: 0.5, slowTime: 2.2, weaken: 0.3 },
      },
    },
  },
  coil: {
    name: "電磁塔",
    role: "装甲に強い",
    text: "装甲を無視して大きなダメージ。空の敵にも届く。値段は高め",
    cost: 115,
    color: "#fff0b0",
    air: true,
    physical: false,
    levels: [
      { damage: 31, cooldown: 1.5, range: 2.4 },
      { damage: 53, cooldown: 1.45, range: 2.5 },
      { damage: 87, cooldown: 1.4, range: 2.6 },
    ],
    evolutions: {
      a: {
        name: "集束光線塔",
        text: "同じ敵を撃ち続けるほど強くなる。ボスに強い",
        stats: { damage: 30, cooldown: 0.4, range: 2.8, ramp: 0.12, rampMax: 1.8 },
      },
      b: {
        name: "融解塔",
        text: "敵の装甲を溶かし、機関砲や榴弾砲も効くようにする",
        stats: { damage: 140, cooldown: 1.3, range: 2.8, melt: 6 },
      },
    },
  },
};

export const MAX_LEVEL = 3;
// 強くする・進化させるのにかかる資材（建てる値段の何倍か）
const UPGRADE_RATES = [0.8, 1.4] as const;
const EVOLVE_RATE = 2.4;

export const upgradeCost = (kind: TowerKind, level: number) =>
  Math.round((TOWERS[kind].cost * UPGRADE_RATES[level - 1]) / 5) * 5;
export const evolveCost = (kind: TowerKind) => Math.round((TOWERS[kind].cost * EVOLVE_RATE) / 5) * 5;

export const towerStats = (kind: TowerKind, level: number, branch: Branch | null): TowerStats =>
  branch ? TOWERS[kind].evolutions[branch].stats : TOWERS[kind].levels[level - 1];
export const towerName = (kind: TowerKind, branch: Branch | null) =>
  branch ? TOWERS[kind].evolutions[branch].name : TOWERS[kind].name;
