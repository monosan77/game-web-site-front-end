"use client";

import { useSyncExternalStore } from "react";
import type { EnemyKind } from "@/app/play/[slug]/_games/outpost/enemies";
import { enemyIcon, readIcon, subscribeIcons, towerIcon } from "@/app/play/[slug]/_games/outpost/scene/icons";
import type { Branch, TowerKind } from "@/app/play/[slug]/_games/outpost/towers";
import { cn } from "@/lib/utils";

type SpriteProps = { className?: string } & (
  | { enemy: EnemyKind; tower?: undefined }
  | { tower: TowerKind; level?: number; branch?: Branch | null; enemy?: undefined }
);

// ボタンや説明に出す、砲台・敵の小さな絵
export function Sprite(props: SpriteProps) {
  const key = props.tower ? towerIcon(props.tower, props.level ?? 1, props.branch ?? null) : enemyIcon(props.enemy);
  const src = useSyncExternalStore(
    subscribeIcons,
    () => readIcon(key),
    () => null,
  );
  return (
    <span
      aria-hidden
      className={cn("inline-block bg-contain bg-center bg-no-repeat", props.className)}
      style={src ? { backgroundImage: `url(${src})` } : undefined}
    />
  );
}
