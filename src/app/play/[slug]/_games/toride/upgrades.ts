import type { TowerKind } from "@/app/play/[slug]/_games/toride/towers";

export type UpgradeKey = "archer" | "cannon" | "ice" | "magic" | "range" | "gold" | "bounty" | "lives";

// 1段階目・2段階目・3段階目に使う★
export const UPGRADE_COSTS = [1, 2, 3] as const;

// ★で買う永久強化。step は1段階ごとに増える量
export const UPGRADES: readonly { key: UpgradeKey; name: string; step: number; text: (level: number) => string }[] = [
  { key: "archer", name: "鋭い矢", step: 0.08, text: (n) => `弓の攻撃力 +${n * 8}%` },
  { key: "cannon", name: "強い火薬", step: 0.08, text: (n) => `大砲の攻撃力 +${n * 8}%` },
  { key: "ice", name: "深い冷気", step: 0.12, text: (n) => `遅くする時間 +${n * 12}%` },
  { key: "magic", name: "古代の呪文", step: 0.08, text: (n) => `魔法の攻撃力 +${n * 8}%` },
  { key: "range", name: "高い見張り台", step: 0.03, text: (n) => `すべての砦の射程 +${n * 3}%` },
  { key: "gold", name: "軍資金", step: 20, text: (n) => `はじめのお金 +${n * 20}` },
  { key: "bounty", name: "宝さがし", step: 0.04, text: (n) => `倒してもらえるお金 +${n * 4}%` },
  { key: "lives", name: "厚い城壁", step: 2, text: (n) => `城のライフ +${n * 2}` },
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
    damage: { archer: 1 + amount("archer"), cannon: 1 + amount("cannon"), ice: 1, magic: 1 + amount("magic") },
    slowTime: 1 + amount("ice"),
    range: 1 + amount("range"),
    gold: amount("gold"),
    bounty: 1 + amount("bounty"),
    lives: amount("lives"),
  };
}
