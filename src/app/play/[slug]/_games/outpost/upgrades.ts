import type { TowerKind } from "@/app/play/[slug]/_games/outpost/towers";

export type UpgradeKey = "gun" | "howitzer" | "cooler" | "coil" | "range" | "gold" | "bounty" | "lives";

// 1段階目・2段階目・3段階目に使う★
export const UPGRADE_COSTS = [1, 2, 3] as const;

// ★で買う永久強化。step は1段階ごとに増える量
export const UPGRADES: readonly { key: UpgradeKey; name: string; step: number; text: (level: number) => string }[] = [
  { key: "gun", name: "徹甲弾", step: 0.08, text: (n) => `機関砲の攻撃力 +${n * 8}%` },
  { key: "howitzer", name: "強装薬", step: 0.08, text: (n) => `榴弾砲の攻撃力 +${n * 8}%` },
  { key: "cooler", name: "冷却剤", step: 0.12, text: (n) => `遅くする時間 +${n * 12}%` },
  { key: "coil", name: "大容量電池", step: 0.08, text: (n) => `電磁塔の攻撃力 +${n * 8}%` },
  { key: "range", name: "観測機", step: 0.03, text: (n) => `すべての砲台の射程 +${n * 3}%` },
  { key: "gold", name: "備蓄", step: 20, text: (n) => `はじめの資材 +${n * 20}` },
  { key: "bounty", name: "残骸回収", step: 0.04, text: (n) => `壊してもらえる資材 +${n * 4}%` },
  { key: "lives", name: "補強壁", step: 2, text: (n) => `基地の耐久 +${n * 2}` },
];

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
  range: number;
  gold: number;
  bounty: number;
  lives: number;
};

export function toBonus(levels: UpgradeLevels): Bonus {
  const amount = (key: UpgradeKey) => (levels[key] ?? 0) * (UPGRADES.find((u) => u.key === key)?.step ?? 0);
  return {
    damage: { gun: 1 + amount("gun"), howitzer: 1 + amount("howitzer"), cooler: 1, coil: 1 + amount("coil") },
    slowTime: 1 + amount("cooler"),
    range: 1 + amount("range"),
    gold: amount("gold"),
    bounty: 1 + amount("bounty"),
    lives: amount("lives"),
  };
}
