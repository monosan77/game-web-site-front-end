export type TowerKind = "gun" | "howitzer" | "cooler" | "coil" | "launcher" | "flamer" | "lance" | "relay";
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
  // 燃やす。1秒あたりのダメージ（装甲を無視する）と、続く時間（秒）
  burn?: number;
  burnTime?: number;
  // 1回に撃つ弾の数（別々の敵を狙う）
  salvo?: number;
  // 空の敵に与えるダメージの倍率
  airRate?: number;
  // 装甲の効きを、この割合だけに抑える
  pierce?: number;
  // 射程の中の砲台を強くする割合（攻撃力・撃つ速さ）と、波ごとに届く資材
  boost?: number;
  haste?: number;
  income?: number;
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

export const TOWER_KINDS: readonly TowerKind[] = [
  "gun",
  "howitzer",
  "cooler",
  "coil",
  "launcher",
  "flamer",
  "lance",
  "relay",
];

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
  launcher: {
    name: "誘導弾砲",
    role: "空に強い・遠い",
    text: "遠くまで追いかける弾。空の敵には2倍のダメージ",
    cost: 110,
    color: "#ff7f6a",
    air: true,
    physical: true,
    levels: [
      { damage: 26, cooldown: 1.9, range: 3.1, splash: 0.55, airRate: 2 },
      { damage: 45, cooldown: 1.85, range: 3.3, splash: 0.6, airRate: 2 },
      { damage: 73, cooldown: 1.8, range: 3.5, splash: 0.65, airRate: 2 },
    ],
    evolutions: {
      a: {
        name: "多連装誘導弾",
        text: "4発を同時に放ち、別々の敵を追いかける",
        stats: { damage: 55, cooldown: 2.1, range: 3.6, splash: 0.65, airRate: 2, salvo: 4 },
      },
      b: {
        name: "要撃ミサイル",
        text: "空の敵に4倍。とても遠くから撃ち落とす",
        stats: { damage: 110, cooldown: 1.6, range: 4.6, splash: 0.7, airRate: 4 },
      },
    },
  },
  flamer: {
    name: "火炎放射器",
    role: "燃やす・近い",
    text: "近くの敵をまとめて燃やす。炎は装甲を無視し、修理も防ぐ。空には届かない",
    cost: 90,
    color: "#ff7a2a",
    air: false,
    physical: true,
    levels: [
      { damage: 3, cooldown: 0.3, range: 1.6, splash: 0.55, burn: 9, burnTime: 2.4 },
      { damage: 5, cooldown: 0.3, range: 1.7, splash: 0.6, burn: 16, burnTime: 2.6 },
      { damage: 8, cooldown: 0.3, range: 1.8, splash: 0.65, burn: 26, burnTime: 2.8 },
    ],
    evolutions: {
      a: {
        name: "焼夷放射塔",
        text: "広く長く燃える炎で、通った敵を焼き続ける",
        stats: { damage: 10, cooldown: 0.3, range: 2.1, splash: 0.9, burn: 42, burnTime: 5 },
      },
      b: {
        name: "青炎溶断機",
        text: "目の前の敵を焼き切る青い炎。装甲も貫く",
        stats: { damage: 30, cooldown: 0.25, range: 1.8, splash: 0.4, burn: 40, burnTime: 2, pierce: 0.2 },
      },
    },
  },
  lance: {
    name: "加速砲",
    role: "一直線に貫く",
    text: "一直線にならんだ敵をまとめて貫く。装甲の効きも半分。まっすぐな道の先に置こう",
    cost: 165,
    color: "#a9c8ff",
    air: true,
    physical: true,
    levels: [
      { damage: 40, cooldown: 2.5, range: 3.2, pierce: 0.5 },
      { damage: 68, cooldown: 2.4, range: 3.4, pierce: 0.5 },
      { damage: 112, cooldown: 2.3, range: 3.6, pierce: 0.5 },
    ],
    evolutions: {
      a: {
        name: "超長距離加速砲",
        text: "戦場のはしまで届き、装甲をほとんど無視する",
        stats: { damage: 225, cooldown: 2.9, range: 5.6, pierce: 0.15 },
      },
      b: {
        name: "連装加速砲",
        text: "休まず撃ち続け、列をなす敵を削り取る",
        stats: { damage: 78, cooldown: 0.95, range: 3.8, pierce: 0.4 },
      },
    },
  },
  relay: {
    name: "管制塔",
    role: "まわりを強く",
    text: "攻撃はしない。まわりの砲台の攻撃力を上げ、迷彩機を見破る",
    cost: 100,
    color: "#9be08a",
    air: true,
    physical: false,
    levels: [
      { damage: 0, cooldown: 1, range: 1.5, boost: 0.18 },
      { damage: 0, cooldown: 1, range: 1.5, boost: 0.26 },
      { damage: 0, cooldown: 1, range: 1.7, boost: 0.34 },
    ],
    evolutions: {
      a: {
        name: "戦術司令塔",
        text: "まわりの砲台の攻撃力 +42%・撃つ速さ +25%",
        stats: { damage: 0, cooldown: 1, range: 1.9, boost: 0.42, haste: 0.25 },
      },
      b: {
        name: "補給管制塔",
        text: "攻撃力 +34%。波のたびに資材が60届く",
        stats: { damage: 0, cooldown: 1, range: 1.7, boost: 0.34, income: 60 },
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
