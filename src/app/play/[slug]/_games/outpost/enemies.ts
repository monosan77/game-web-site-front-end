export type EnemyKind = "rover" | "strider" | "drone" | "tank" | "mechanic" | "carrier" | "crawler" | "fortress";

export type EnemyType = {
  name: string;
  // 特徴と、効く砲台
  text: string;
  hp: number;
  // 1秒に進むマス
  speed: number;
  gold: number;
  // 基地に入られたときに減る耐久
  damage: number;
  // 機関砲・榴弾砲のダメージを減らす割合
  armor: number;
  flying?: boolean;
  boss?: boolean;
  // 体の大きさ（マス）
  size: number;
  // 壊れたときに出てくる子機の数
  split?: number;
  // 回復役。every 秒ごとに、radius マス以内の仲間の体力を最大の rate だけ戻す
  heal?: { every: number; radius: number; rate: number };
  // ボスが呼ぶ仲間
  summon?: { every: number; kind: EnemyKind; count: number };
};

export const ENEMIES: Record<EnemyKind, EnemyType> = {
  rover: {
    name: "無人車",
    text: "ふつうの敵。どの砲台でも倒せる",
    hp: 42,
    speed: 0.9,
    gold: 6,
    damage: 1,
    armor: 0,
    size: 0.32,
  },
  strider: {
    name: "二足偵察機",
    text: "足がとても速い。冷却塔で遅くしよう",
    hp: 40,
    speed: 1.75,
    gold: 7,
    damage: 1,
    armor: 0,
    size: 0.32,
  },
  drone: {
    name: "ドローン",
    text: "道を通らず、まっすぐ基地へ飛ぶ。榴弾砲は届かない",
    hp: 34,
    speed: 0.95,
    gold: 8,
    damage: 1,
    armor: 0,
    flying: true,
    size: 0.3,
  },
  tank: {
    name: "重戦車",
    text: "機関砲と榴弾砲がほとんど効かない。電磁塔で倒そう",
    hp: 105,
    speed: 0.6,
    gold: 13,
    damage: 2,
    armor: 0.75,
    size: 0.36,
  },
  mechanic: {
    name: "修理車",
    text: "まわりの仲間を直す。早めに倒そう",
    hp: 85,
    speed: 0.75,
    gold: 14,
    damage: 1,
    armor: 0,
    size: 0.34,
    heal: { every: 2.2, radius: 1.6, rate: 0.1 },
  },
  carrier: {
    name: "輸送車",
    text: "壊すと中から子機が3機出てくる。まとめて攻撃が効く",
    hp: 210,
    speed: 0.6,
    gold: 14,
    damage: 3,
    armor: 0,
    size: 0.44,
    split: 3,
  },
  crawler: {
    name: "子機",
    text: "輸送車から出てくる、すばしこい小型機",
    hp: 26,
    speed: 1.15,
    gold: 2,
    damage: 1,
    armor: 0,
    size: 0.22,
  },
  fortress: {
    name: "六脚要塞",
    text: "歩きながら仲間を呼び続ける、巨大な機体",
    hp: 2600,
    speed: 0.36,
    gold: 150,
    damage: 15,
    armor: 0.15,
    boss: true,
    size: 0.68,
    summon: { every: 5, kind: "rover", count: 2 },
  },
};
