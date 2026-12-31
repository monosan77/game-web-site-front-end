export type EnemyKind = "slime" | "boar" | "bat" | "turtle" | "mushroom" | "bigSlime" | "miniSlime" | "king";

export type EnemyType = {
  name: string;
  // 特徴と、効く砦
  text: string;
  hp: number;
  // 1秒に進むマス
  speed: number;
  gold: number;
  // 城に入られたときに減るライフ
  damage: number;
  // 弓・大砲のダメージを減らす割合
  armor: number;
  flying?: boolean;
  boss?: boolean;
  // 体の大きさ（マス）
  size: number;
  // 倒れたときに分かれる数（ミニスライム）
  split?: number;
  // 回復役。every 秒ごとに、radius マス以内の仲間の体力を最大の rate だけ戻す
  heal?: { every: number; radius: number; rate: number };
  // ボスが呼ぶ仲間
  summon?: { every: number; kind: EnemyKind; count: number };
};

export const ENEMIES: Record<EnemyKind, EnemyType> = {
  slime: {
    name: "スライム",
    text: "ふつうの敵。どの砦でも倒せる",
    hp: 42,
    speed: 0.9,
    gold: 6,
    damage: 1,
    armor: 0,
    size: 0.32,
  },
  boar: {
    name: "いのしし",
    text: "足がとても速い。氷で遅くしよう",
    hp: 40,
    speed: 1.75,
    gold: 7,
    damage: 1,
    armor: 0,
    size: 0.32,
  },
  bat: {
    name: "こうもり",
    text: "道を通らず、まっすぐ城へ飛ぶ。大砲は届かない",
    hp: 34,
    speed: 0.95,
    gold: 8,
    damage: 1,
    armor: 0,
    flying: true,
    size: 0.3,
  },
  turtle: {
    name: "よろいガメ",
    text: "弓と大砲がほとんど効かない。魔法で倒そう",
    hp: 105,
    speed: 0.6,
    gold: 13,
    damage: 2,
    armor: 0.75,
    size: 0.36,
  },
  mushroom: {
    name: "いやしキノコ",
    text: "まわりの仲間を回復する。早めに倒そう",
    hp: 85,
    speed: 0.75,
    gold: 14,
    damage: 1,
    armor: 0,
    size: 0.34,
    heal: { every: 2.2, radius: 1.6, rate: 0.1 },
  },
  bigSlime: {
    name: "でかスライム",
    text: "倒すと3匹に分かれる。まとめて攻撃が効く",
    hp: 210,
    speed: 0.6,
    gold: 14,
    damage: 3,
    armor: 0,
    size: 0.44,
    split: 3,
  },
  miniSlime: {
    name: "ミニスライム",
    text: "でかスライムから分かれた、すばしこい子ども",
    hp: 26,
    speed: 1.15,
    gold: 2,
    damage: 1,
    armor: 0,
    size: 0.22,
  },
  king: {
    name: "キングスライム",
    text: "草原の王さま。歩きながら仲間を呼び続ける",
    hp: 2600,
    speed: 0.36,
    gold: 150,
    damage: 15,
    armor: 0.15,
    boss: true,
    size: 0.68,
    summon: { every: 5, kind: "slime", count: 2 },
  },
};
