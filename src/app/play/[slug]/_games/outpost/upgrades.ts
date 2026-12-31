import type { SkillKey } from "@/app/play/[slug]/_games/outpost/skills";
import type { TowerKind } from "@/app/play/[slug]/_games/outpost/towers";

export type UpgradeKey =
  | TowerKind
  | SkillKey
  | "recharge"
  | "range"
  | "evolve"
  | "hunter"
  | "gold"
  | "bounty"
  | "supply"
  | "salvage"
  | "lives";

// 1段階目・2段階目・3段階目に使う★
export const UPGRADE_COSTS = [1, 2, 3] as const;

type Upgrade = { key: UpgradeKey; name: string; step: number; text: (level: number) => string };

// ★で買う永久強化。step は1段階ごとに増える量
export const UPGRADE_GROUPS: readonly { title: string; items: readonly Upgrade[] }[] = [
  {
    title: "砲台",
    items: [
      { key: "gun", name: "徹甲弾", step: 0.08, text: (n) => `機関砲の攻撃力 +${n * 8}%` },
      { key: "howitzer", name: "強装薬", step: 0.08, text: (n) => `榴弾砲の攻撃力 +${n * 8}%` },
      { key: "cooler", name: "冷却剤", step: 0.12, text: (n) => `遅くする時間 +${n * 12}%` },
      { key: "coil", name: "大容量電池", step: 0.08, text: (n) => `電磁塔の攻撃力 +${n * 8}%` },
      { key: "launcher", name: "高性能弾頭", step: 0.08, text: (n) => `誘導弾砲の攻撃力 +${n * 8}%` },
      { key: "flamer", name: "濃縮燃料", step: 0.08, text: (n) => `火炎放射器の攻撃力と炎 +${n * 8}%` },
      { key: "lance", name: "超伝導レール", step: 0.08, text: (n) => `加速砲の攻撃力 +${n * 8}%` },
      { key: "relay", name: "高速回線", step: 0.03, text: (n) => `管制塔の攻撃力アップ +${n * 3}%` },
      { key: "range", name: "観測機", step: 0.03, text: (n) => `すべての砲台の射程 +${n * 3}%` },
      { key: "evolve", name: "改造技師", step: 0.06, text: (n) => `進化にかかる資材 -${n * 6}%` },
      { key: "hunter", name: "対大型弾", step: 0.06, text: (n) => `ボス・中ボスへのダメージ +${n * 6}%` },
    ],
  },
  {
    title: "必殺技",
    items: [
      { key: "strike", name: "大型弾頭", step: 0.15, text: (n) => `軌道砲撃のダメージ +${n * 15}%` },
      { key: "pulse", name: "増幅アンテナ", step: 0.5, text: (n) => `電磁パルスで止める時間 +${n * 0.5}秒` },
      { key: "overdrive", name: "予備動力", step: 1.5, text: (n) => `過給の時間 +${n * 1.5}秒` },
      { key: "recharge", name: "急速充電", step: 0.07, text: (n) => `必殺技の待ち時間 -${n * 7}%` },
    ],
  },
  {
    title: "基地",
    items: [
      { key: "gold", name: "備蓄", step: 20, text: (n) => `はじめの資材 +${n * 20}` },
      { key: "bounty", name: "残骸回収", step: 0.04, text: (n) => `壊してもらえる資材 +${n * 4}%` },
      { key: "supply", name: "定期輸送", step: 5, text: (n) => `波が始まるときの資材 +${n * 5}` },
      { key: "salvage", name: "解体工場", step: 0.06, text: (n) => `砲台を売って戻る資材 +${n * 6}%` },
      { key: "lives", name: "補強壁", step: 2, text: (n) => `基地の耐久 +${n * 2}` },
    ],
  },
];
export const UPGRADES: readonly Upgrade[] = UPGRADE_GROUPS.flatMap(({ items }) => items);

export type UpgradeLevels = Partial<Record<UpgradeKey, number>>;

export const spentStars = (levels: UpgradeLevels) =>
  UPGRADES.reduce(
    (sum, { key }) => sum + UPGRADE_COSTS.slice(0, levels[key] ?? 0).reduce<number>((s, cost) => s + cost, 0),
    0,
  );

// 対戦に効く強さにまとめたもの
export type Bonus = {
  damage: Record<TowerKind, number>;
  slowTime: number;
  boost: number;
  range: number;
  evolveCost: number;
  bossDamage: number;
  strike: number;
  pulse: number;
  overdrive: number;
  cooldown: number;
  gold: number;
  bounty: number;
  supply: number;
  salvage: number;
  lives: number;
};

export function toBonus(levels: UpgradeLevels): Bonus {
  const amount = (key: UpgradeKey) => (levels[key] ?? 0) * (UPGRADES.find((u) => u.key === key)?.step ?? 0);
  return {
    damage: {
      gun: 1 + amount("gun"),
      howitzer: 1 + amount("howitzer"),
      cooler: 1,
      coil: 1 + amount("coil"),
      launcher: 1 + amount("launcher"),
      flamer: 1 + amount("flamer"),
      lance: 1 + amount("lance"),
      relay: 1,
    },
    slowTime: 1 + amount("cooler"),
    boost: amount("relay"),
    range: 1 + amount("range"),
    evolveCost: 1 - amount("evolve"),
    bossDamage: 1 + amount("hunter"),
    strike: 1 + amount("strike"),
    pulse: amount("pulse"),
    overdrive: amount("overdrive"),
    cooldown: 1 - amount("recharge"),
    gold: amount("gold"),
    bounty: 1 + amount("bounty"),
    supply: amount("supply"),
    salvage: amount("salvage"),
    lives: amount("lives"),
  };
}
