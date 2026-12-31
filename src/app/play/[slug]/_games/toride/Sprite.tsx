"use client";

import { useEffect, useRef } from "react";
import { drawEnemy } from "@/app/play/[slug]/_games/toride/drawEnemies";
import { drawTower } from "@/app/play/[slug]/_games/toride/drawTowers";
import { ENEMIES, type EnemyKind } from "@/app/play/[slug]/_games/toride/enemies";
import type { Branch, TowerKind } from "@/app/play/[slug]/_games/toride/towers";

type SpriteProps = { className?: string } & (
  | { enemy: EnemyKind; tower?: undefined }
  | { tower: TowerKind; level?: number; branch?: Branch | null; enemy?: undefined }
);

const SIZE = 132;

// ボタンや説明に出す、砦・敵の小さな絵（盤と同じ描き方を使う）
export function Sprite(props: SpriteProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { enemy, tower, className } = props;
  const level = props.tower ? (props.level ?? 1) : 1;
  const branch = props.tower ? (props.branch ?? null) : null;

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, SIZE, SIZE);
    // 砦・敵とも 44 の幅に収める
    ctx.scale(SIZE / 44, SIZE / 44);
    if (tower) {
      ctx.translate(22, 29);
      ctx.scale(0.78, 0.78);
      drawTower(ctx, { kind: tower, level, branch, angle: -0.6, recoil: 0 }, 0);
    } else if (enemy) {
      ctx.translate(22, ENEMIES[enemy].flying ? 28 : 24);
      const fit = 0.36 / ENEMIES[enemy].size;
      ctx.scale(fit, fit);
      drawEnemy(ctx, { kind: enemy, facing: 1, time: 0.3 });
    }
  }, [enemy, tower, level, branch]);

  return <canvas ref={ref} width={SIZE} height={SIZE} className={className} aria-hidden />;
}
