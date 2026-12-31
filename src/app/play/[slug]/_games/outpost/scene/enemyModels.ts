import type { BufferGeometry } from "three";
import type { EnemyKind } from "@/app/play/[slug]/_games/outpost/enemies";
import { LATER_ENEMIES } from "@/app/play/[slug]/_games/outpost/scene/laterEnemies";
import {
  assemble,
  ball,
  both,
  box,
  COLORS,
  cylinder,
  part,
  ring,
  rod,
  track,
  wheel,
} from "@/app/play/[slug]/_games/outpost/scene/kit";

const { black, hull, metal, orange, red } = COLORS;
const ACROSS = Math.PI / 2;
const RUST = "#8a3420";

// どれも前（進む向き）は +z
const MAKERS: Record<EnemyKind, () => BufferGeometry> = {
  ...LATER_ENEMIES,
  rover: () =>
    assemble(
      part(box(0.3, 0.12, 0.46), hull, { p: [0, 0.2, 0] }),
      part(cylinder(0.12, 0.19, 0.12, 4), hull, { p: [0, 0.32, -0.05], r: [0, 0.785, 0], flat: true }),
      both((x) => [-0.17, 0.02, 0.2].map((z) => wheel(x * 0.2, z, 0.095))),
      part(box(0.18, 0.04, 0.02), red, { p: [0, 0.22, 0.235], glow: 2, ao: 0 }),
      part(box(0.1, 0.02, 0.2), RUST, { p: [0, 0.385, -0.06], ao: 0 }),
      rod([0, 0.33, 0], [0, 0.35, 0.33], 0.025, 0.02, metal),
    ),
  strider: () =>
    assemble(
      both((x) => [
        rod([x * 0.09, 0.5, 0], [x * 0.14, 0.33, -0.15], 0.035, 0.03, metal),
        rod([x * 0.14, 0.33, -0.15], [x * 0.14, 0.05, 0.04 + x * 0.07], 0.03, 0.022, black),
        part(box(0.09, 0.04, 0.2), black, { p: [x * 0.14, 0.02, 0.08 + x * 0.07] }),
        rod([x * 0.17, 0.57, -0.06], [x * 0.17, 0.55, 0.32], 0.034, 0.022, metal),
      ]),
      part(box(0.24, 0.18, 0.32), hull, { p: [0, 0.58, 0.04] }),
      part(box(0.18, 0.09, 0.16), RUST, { p: [0, 0.7, -0.03] }),
      part(ball(0.055, 10, 7), red, { p: [0, 0.59, 0.2], glow: 2.2, ao: 0 }),
    ),
  drone: () =>
    assemble(
      part(box(0.18, 0.1, 0.34), hull, { p: [0, 0.9, 0] }),
      part(box(0.1, 0.03, 0.2), RUST, { p: [0, 0.96, -0.02], ao: 0 }),
      part(box(0.07, 0.045, 0.03), red, { p: [0, 0.88, 0.18], glow: 2.2, ao: 0 }),
      both((x) =>
        both((z) => [
          rod([x * 0.07, 0.92, z * 0.09], [x * 0.28, 0.95, z * 0.24], 0.022, 0.018, metal),
          part(ring(0.13, 0.018, 18), black, { p: [x * 0.28, 0.97, z * 0.24], r: [ACROSS, 0, 0] }),
          part(box(0.24, 0.008, 0.035), metal, { p: [x * 0.28, 0.98, z * 0.24], r: [0, x * z + 0.5, 0], ao: 0 }),
        ]),
      ),
      rod([0, 0.84, 0], [0, 0.82, 0.24], 0.022, 0.016, black),
    ),
  tank: () =>
    assemble(
      track(-0.23, 0.56, 0.2),
      track(0.23, 0.56, 0.2),
      part(box(0.38, 0.17, 0.6), hull, { p: [0, 0.23, 0] }),
      part(cylinder(0.17, 0.28, 0.18, 6), hull, { p: [0, 0.4, -0.05], flat: true }),
      rod([0, 0.41, 0.08], [0, 0.44, 0.56], 0.045, 0.038, metal, { n: 8 }),
      rod([0, 0.438, 0.5], [0, 0.445, 0.62], 0.058, 0.058, black, { n: 8 }),
      part(box(0.12, 0.03, 0.03), red, { p: [0, 0.38, 0.18], glow: 2, ao: 0 }),
      // 厚い装甲板
      both((x) => part(box(0.045, 0.17, 0.62), "#7b7f88", { p: [x * 0.31, 0.24, 0], r: [0, 0, x * 0.12], glow: -0.5 })),
      part(cylinder(0.1, 0.1, 0.03, 8), RUST, { p: [0, 0.5, -0.05], ao: 0 }),
    ),
  mechanic: () =>
    assemble(
      track(-0.18, 0.44, 0.16),
      track(0.18, 0.44, 0.16),
      part(box(0.3, 0.2, 0.42), hull, { p: [0, 0.26, 0] }),
      part(box(0.2, 0.035, 0.06), "#5dff9a", { p: [0, 0.38, -0.04], glow: 1.8, ao: 0 }),
      part(box(0.06, 0.035, 0.2), "#5dff9a", { p: [0, 0.38, -0.04], glow: 1.8, ao: 0 }),
      rod([0.12, 0.36, -0.14], [0.16, 0.7, -0.02], 0.03, 0.024, orange),
      rod([0.16, 0.7, -0.02], [0.1, 0.62, 0.3], 0.024, 0.018, orange),
      part(ball(0.035, 8, 6), "#5dff9a", { p: [0.1, 0.6, 0.31], glow: 2, ao: 0 }),
      part(box(0.14, 0.035, 0.02), red, { p: [0, 0.28, 0.215], glow: 2, ao: 0 }),
    ),
  carrier: () =>
    assemble(
      both((x) => [-0.32, -0.08, 0.32].map((z) => wheel(x * 0.24, z, 0.12))),
      part(box(0.44, 0.1, 0.92), black, { p: [0, 0.2, 0] }),
      part(box(0.5, 0.36, 0.6), hull, { p: [0, 0.44, -0.14] }),
      [-0.34, -0.14, 0.06].map((z) => part(box(0.53, 0.38, 0.045), RUST, { p: [0, 0.44, z], ao: 0.1 })),
      part(box(0.4, 0.26, 0.24), hull, { p: [0, 0.38, 0.34] }),
      part(box(0.32, 0.05, 0.02), red, { p: [0, 0.42, 0.465], glow: 2, ao: 0 }),
      part(cylinder(0.09, 0.09, 0.03), "#ff9a4a", { p: [0, 0.64, -0.14], glow: 1.2, ao: 0 }),
    ),
  crawler: () =>
    assemble(
      part(ball(0.12, 8, 6), hull, { p: [0, 0.17, 0], s: [1, 0.7, 1.25], flat: true }),
      part(ball(0.045, 8, 6), red, { p: [0, 0.18, 0.14], glow: 2.2, ao: 0 }),
      both((x) =>
        [-0.1, 0.1].map((z) => [
          rod([x * 0.08, 0.17, z], [x * 0.2, 0.25, z * 1.4], 0.02, 0.018, metal),
          rod([x * 0.2, 0.25, z * 1.4], [x * 0.26, 0, z * 1.9], 0.018, 0.008, black),
        ]),
      ),
    ),
  fortress: () =>
    assemble(
      part(cylinder(0.33, 0.45, 0.32, 8), hull, { p: [0, 0.72, 0], r: [0, 0.39, 0], s: [1, 1, 1.3], flat: true }),
      part(cylinder(0.2, 0.32, 0.2, 8), black, { p: [0, 0.97, -0.08], r: [0, 0.39, 0], flat: true }),
      part(box(0.4, 0.07, 0.05), red, { p: [0, 0.72, 0.52], glow: 2.4, ao: 0 }),
      part(cylinder(0.12, 0.12, 0.06, 14), "#ff7a3a", { p: [0, 1.08, -0.08], glow: 1.6, ao: 0 }),
      both((x) => [
        [-1, 0, 1].map((z) => [
          rod([x * 0.32, 0.72, z * 0.3], [x * 0.68, 1.0, z * 0.5], 0.075, 0.055, metal, { n: 8 }),
          rod([x * 0.68, 1.0, z * 0.5], [x * 0.86, 0.02, z * 0.66], 0.06, 0.02, black),
          part(ball(0.075, 8, 6), RUST, { p: [x * 0.68, 1.0, z * 0.5] }),
        ]),
        rod([x * 0.19, 0.96, 0.05], [x * 0.19, 0.99, 0.72], 0.055, 0.042, metal, { n: 8 }),
        part(box(0.14, 0.17, 0.3), hull, { p: [x * 0.25, 1.1, -0.17] }),
        [-0.03, 0.03].map((d) =>
          part(cylinder(0.028, 0.028, 0.02, 8), red, {
            p: [x * 0.25 + d, 1.1, -0.01],
            r: [ACROSS, 0, 0],
            glow: 1.2,
            ao: 0,
          }),
        ),
      ]),
    ),
};
export const makeEnemy = (kind: EnemyKind) => MAKERS[kind]();
// 盤の上での大きさ・体力の棒を出す高さ・目の光の大きさ
export const BODY: Record<EnemyKind, { scale: number; top: number; eye: number }> = {
  rover: { scale: 1.12, top: 0.62, eye: 0.6 },
  strider: { scale: 1.12, top: 0.98, eye: 0.6 },
  drone: { scale: 1.12, top: 1.3, eye: 0.6 },
  tank: { scale: 1.2, top: 0.8, eye: 0.7 },
  mechanic: { scale: 1.15, top: 0.95, eye: 0.6 },
  carrier: { scale: 1.05, top: 0.9, eye: 0.9 },
  crawler: { scale: 1.05, top: 0.45, eye: 0.4 },
  skimmer: { scale: 1.12, top: 0.6, eye: 0.6 },
  warden: { scale: 1.15, top: 0.95, eye: 0.6 },
  bomber: { scale: 1.15, top: 1.35, eye: 0.7 },
  mole: { scale: 1.15, top: 0.65, eye: 0.6 },
  jammer: { scale: 1.12, top: 0.95, eye: 0.6 },
  phantom: { scale: 1.1, top: 0.65, eye: 0.35 },
  juggernaut: { scale: 1.05, top: 1.0, eye: 0.9 },
  ram: { scale: 1.2, top: 1.05, eye: 1.2 },
  gunship: { scale: 1.2, top: 1.45, eye: 1.2 },
  breaker: { scale: 1.15, top: 1.25, eye: 1.2 },
  excavator: { scale: 1.2, top: 1.05, eye: 1.2 },
  commander: { scale: 1.2, top: 1.3, eye: 1.2 },
  fortress: { scale: 1.4, top: 1.5, eye: 1.9 },
  airship: { scale: 1.45, top: 1.8, eye: 1.9 },
  crucible: { scale: 1.35, top: 1.8, eye: 1.7 },
  overlord: { scale: 1.45, top: 1.8, eye: 2.4 },
};
