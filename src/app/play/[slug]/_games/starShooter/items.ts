// 金色の敵が落とすアイテム。落とすときに出やすさ（weight）に応じてランダムに決まり、そのあとは変わらない
import { WEAPONS, type WeaponId } from "@/app/play/[slug]/_games/starShooter/weapons";

// 武器のアイテムと、1回だけ攻撃を防ぐバリア
export type ItemKind = WeaponId | "barrier";

export type ItemType = {
  label: string;
  symbol: string;
  color: string;
  // 出やすさ（合計に対する割合が出る確率）
  weight: number;
  // レアアイテム（光らせて目立たせる）
  rare: boolean;
};

export const ITEM_TYPES: Record<ItemKind, ItemType> = {
  straight: { ...pickWeapon("straight"), weight: 27, rare: false },
  wide: { ...pickWeapon("wide"), weight: 27, rare: false },
  side: { ...pickWeapon("side"), weight: 21, rare: false },
  laser: { ...pickWeapon("laser"), weight: 10, rare: true },
  barrier: { label: "バリア", symbol: "B", color: "#60a5fa", weight: 10, rare: false },
  homing: { ...pickWeapon("homing"), weight: 5, rare: true },
};

function pickWeapon(id: WeaponId): Pick<ItemType, "label" | "symbol" | "color"> {
  const { label, symbol, color } = WEAPONS[id];
  return { label, symbol, color };
}

const ITEM_KINDS = Object.keys(ITEM_TYPES) as ItemKind[];

// 出やすさに応じて、落とすアイテムを決める
export function rollItem(random: () => number = Math.random): ItemKind {
  const total = ITEM_KINDS.reduce((sum, kind) => sum + ITEM_TYPES[kind].weight, 0);
  let rest = random() * total;
  for (const kind of ITEM_KINDS) {
    rest -= ITEM_TYPES[kind].weight;
    if (rest < 0) return kind;
  }
  return ITEM_KINDS[ITEM_KINDS.length - 1];
}

export function isWeapon(kind: ItemKind): kind is WeaponId {
  return kind !== "barrier";
}
