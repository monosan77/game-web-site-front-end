import type { BufferGeometry } from "three";
import type { EnemyKind } from "@/app/play/[slug]/_games/outpost/enemies";
import {
  around,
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

// 2章から先の敵・中ボス・章のボスの形。どれも前（進む向き）は +z
const { black, hull, metal, red } = COLORS;
const ACROSS = Math.PI / 2;
const RUST = "#8a3420";
const PLATE = "#7b7f88";
const ICE = "#8fd8ff";
const HOT = "#ff7a2a";
const eye = (w: number, x: number, y: number, z: number) =>
  part(box(w, 0.045, 0.025), red, { p: [x, y, z], glow: 2.3, ao: 0 });
// 台の上の砲塔と砲身
const turret = (y: number, z: number, radius: number, reach: number) => [
  part(cylinder(radius * 0.7, radius, 0.16, 6), hull, { p: [0, y, z], flat: true }),
  rod([0, y + 0.02, z + radius * 0.4], [0, y + 0.05, z + reach], 0.05, 0.04, metal, { n: 8 }),
  rod([0, y + 0.047, z + reach - 0.05], [0, y + 0.053, z + reach + 0.06], 0.062, 0.062, black, { n: 8 }),
];

export const LATER_ENEMIES = {
  skimmer: () =>
    assemble(
      part(cylinder(0.23, 0.29, 0.09, 12), black, { p: [0, 0.12, 0], s: [0.85, 1, 1.25] }),
      part(box(0.24, 0.1, 0.42), hull, { p: [0, 0.21, 0.02] }),
      part(box(0.16, 0.08, 0.16), RUST, { p: [0, 0.29, 0.05] }),
      both((x) => [
        part(ring(0.09, 0.02, 14), metal, { p: [x * 0.12, 0.35, -0.22] }),
        part(box(0.15, 0.02, 0.02), black, { p: [x * 0.12, 0.35, -0.22], r: [0, 0, x], ao: 0 }),
      ]),
      part(ring(0.27, 0.015, 24), ICE, { p: [0, 0.075, 0], r: [ACROSS, 0, 0], s: [0.9, 1.3, 1], glow: 1.3, ao: 0 }),
      eye(0.14, 0, 0.23, 0.24),
    ),
  warden: () =>
    assemble(
      track(-0.19, 0.48, 0.18),
      track(0.19, 0.48, 0.18),
      part(box(0.32, 0.2, 0.46), hull, { p: [0, 0.27, -0.02] }),
      part(box(0.2, 0.12, 0.2), black, { p: [0, 0.42, -0.08] }),
      // 前に構えた盾と、バリアの発生器
      [-0.62, 0, 0.62].map((r) =>
        part(box(0.2, 0.34, 0.04), PLATE, {
          p: [Math.sin(r) * 0.3, 0.32, 0.1 + Math.cos(r) * 0.22],
          r: [0, r, 0],
          glow: -0.5,
        }),
      ),
      eye(0.12, 0, 0.42, 0.03),
      rod([0, 0.45, -0.12], [0, 0.66, -0.12], 0.03, 0.02, metal),
      part(ball(0.06, 10, 8), "#7fd4ff", { p: [0, 0.69, -0.12], glow: 1.8, ao: 0 }),
    ),
  bomber: () =>
    assemble(
      part(ball(0.17, 12, 8), hull, { p: [0, 0.95, 0], s: [0.85, 0.62, 2.1], flat: true }),
      part(box(1.02, 0.045, 0.24), hull, { p: [0, 0.97, 0.02] }),
      part(box(0.42, 0.035, 0.13), hull, { p: [0, 1.02, -0.32] }),
      both((x) => [
        part(box(0.04, 0.17, 0.12), RUST, { p: [x * 0.18, 1.08, -0.34] }),
        part(cylinder(0.075, 0.075, 0.26, 10), black, { p: [x * 0.31, 0.93, 0.06], r: [ACROSS, 0, 0] }),
        part(cylinder(0.055, 0.055, 0.02, 10), HOT, { p: [x * 0.31, 0.93, -0.08], r: [ACROSS, 0, 0], glow: 2, ao: 0 }),
        part(box(0.1, 0.05, 0.2), RUST, { p: [x * 0.44, 1.0, 0.02], ao: 0 }),
      ]),
      part(cylinder(0.05, 0.05, 0.22, 8), metal, { p: [0, 0.82, 0.02], r: [ACROSS, 0, 0] }),
      eye(0.1, 0, 0.95, 0.345),
    ),
  mole: () =>
    assemble(
      track(-0.19, 0.42, 0.18),
      track(0.19, 0.42, 0.18),
      part(box(0.3, 0.22, 0.4), hull, { p: [0, 0.27, -0.06] }),
      part(box(0.31, 0.05, 0.12), "#d8a02a", { p: [0, 0.36, -0.1], ao: 0 }),
      // 先のドリル
      rod([0, 0.27, 0.12], [0, 0.25, 0.52], 0.16, 0.012, metal, { n: 10, glow: -0.8 }),
      [0.2, 0.28, 0.36].map((z, i) =>
        part(ring(0.135 - i * 0.034, 0.017, 14), black, { p: [0, 0.266, z], r: [0.25, 0, 0] }),
      ),
      both((x) => part(ball(0.035, 8, 6), red, { p: [x * 0.12, 0.39, 0.12], glow: 2.3, ao: 0 })),
    ),
  jammer: () =>
    assemble(
      both((x) => [-0.17, 0.17].map((z) => wheel(x * 0.19, z, 0.11))),
      part(box(0.32, 0.14, 0.5), hull, { p: [0, 0.23, 0] }),
      part(box(0.26, 0.1, 0.16), black, { p: [0, 0.34, 0.12] }),
      rod([0, 0.28, -0.1], [0, 0.68, -0.1], 0.035, 0.028, metal),
      [0.46, 0.56, 0.66].map((y, i) =>
        part(ring(0.19 - i * 0.045, 0.018, 20), "#c45cff", { p: [0, y, -0.1], r: [ACROSS, 0, 0], glow: 1.7, ao: 0 }),
      ),
      part(ball(0.05, 8, 6), "#e2b0ff", { p: [0, 0.73, -0.1], glow: 2, ao: 0 }),
      eye(0.14, 0, 0.35, 0.21),
    ),
  phantom: () =>
    assemble(
      part(cylinder(0.02, 0.27, 0.62, 4), "#26282e", {
        p: [0, 0.3, 0.05],
        r: [ACROSS, 0, 0],
        s: [1, 1, 0.42],
        flat: true,
      }),
      both((x) => [
        rod([x * 0.12, 0.28, -0.12], [x * 0.34, 0.36, -0.2], 0.022, 0.014, metal),
        rod([x * 0.34, 0.36, -0.2], [x * 0.38, 0.0, -0.05], 0.018, 0.006, black),
        rod([x * 0.1, 0.28, 0.06], [x * 0.28, 0.35, 0.16], 0.02, 0.014, metal),
        rod([x * 0.28, 0.35, 0.16], [x * 0.32, 0.0, 0.28], 0.016, 0.006, black),
        part(box(0.02, 0.1, 0.16), "#3a3d46", { p: [x * 0.12, 0.38, -0.18], r: [0, 0, x * -0.5] }),
      ]),
      part(box(0.025, 0.025, 0.28), "#ff4a6a", { p: [0, 0.39, -0.02], r: [0.2, 0, 0], glow: 2, ao: 0 }),
    ),
  juggernaut: () =>
    assemble(
      track(-0.29, 0.8, 0.27),
      track(0.29, 0.8, 0.27),
      part(box(0.5, 0.24, 0.84), hull, { p: [0, 0.32, 0] }),
      both((x) => part(box(0.06, 0.24, 0.86), PLATE, { p: [x * 0.39, 0.33, 0], r: [0, 0, x * 0.14], glow: -0.5 })),
      part(box(0.56, 0.2, 0.06), PLATE, { p: [0, 0.34, 0.44], r: [-0.4, 0, 0], glow: -0.5 }),
      part(cylinder(0.21, 0.31, 0.24, 6), hull, { p: [0, 0.55, -0.08], flat: true }),
      both((x) => [
        rod([x * 0.08, 0.57, 0.08], [x * 0.08, 0.61, 0.66], 0.048, 0.04, metal, { n: 8 }),
        rod([x * 0.08, 0.605, 0.6], [x * 0.08, 0.615, 0.72], 0.06, 0.06, black, { n: 8 }),
        part(cylinder(0.04, 0.04, 0.24, 8), black, { p: [x * 0.17, 0.62, -0.36], r: [0.4, 0, 0] }),
      ]),
      eye(0.18, 0, 0.56, 0.15),
      part(cylinder(0.11, 0.11, 0.03, 8), RUST, { p: [0, 0.68, -0.08], ao: 0 }),
    ),

  // --- 中ボス ---
  ram: () =>
    assemble(
      both((x) => [-0.34, -0.04, 0.28].map((z) => wheel(x * 0.31, z, 0.15))),
      part(box(0.5, 0.26, 0.86), hull, { p: [0, 0.33, -0.04] }),
      part(cylinder(0.2, 0.32, 0.2, 4), hull, { p: [0, 0.55, -0.14], r: [0, 0.785, 0], flat: true }),
      // 前の衝角
      both((x) => part(box(0.42, 0.34, 0.07), PLATE, { p: [x * 0.17, 0.3, 0.5], r: [0, x * 0.65, 0], glow: -0.6 })),
      [-0.2, 0, 0.2].map((x) =>
        rod([x, 0.3, 0.5 - Math.abs(x) * 0.7], [x, 0.3, 0.76 - Math.abs(x) * 0.7], 0.045, 0.004, metal, { glow: -0.8 }),
      ),
      both((x) => [
        rod([x * 0.16, 0.5, -0.42], [x * 0.2, 0.86, -0.54], 0.055, 0.065, black, { n: 10 }),
        part(ball(0.05, 8, 6), HOT, { p: [x * 0.2, 0.87, -0.54], glow: 2, ao: 0 }),
        part(box(0.06, 0.07, 0.6), RUST, { p: [x * 0.26, 0.47, -0.02], ao: 0 }),
      ]),
      eye(0.24, 0, 0.55, 0.04),
    ),
  gunship: () =>
    assemble(
      part(ball(0.26, 14, 8), hull, { p: [0, 0.95, 0], s: [0.9, 0.62, 1.9], flat: true }),
      part(box(0.3, 0.12, 0.5), black, { p: [0, 0.8, -0.02] }),
      both((x) => [
        rod([x * 0.2, 0.98, 0.16], [x * 0.52, 1.03, 0.24], 0.045, 0.04, metal),
        rod([x * 0.2, 0.98, -0.2], [x * 0.52, 1.03, -0.3], 0.045, 0.04, metal),
        [0.24, -0.3].map((z) => [
          part(ring(0.23, 0.032, 22), black, { p: [x * 0.56, 1.05, z], r: [ACROSS, 0, 0] }),
          part(box(0.44, 0.01, 0.05), metal, { p: [x * 0.56, 1.06, z], r: [0, x * 0.7 + z, 0], ao: 0 }),
          part(box(0.44, 0.01, 0.05), metal, { p: [x * 0.56, 1.06, z], r: [0, x * 0.7 + z + ACROSS, 0], ao: 0 }),
        ]),
        part(box(0.05, 0.06, 0.4), RUST, { p: [x * 0.22, 0.92, 0], ao: 0 }),
        rod([x * 0.1, 0.78, 0.1], [x * 0.1, 0.76, 0.52], 0.03, 0.024, metal),
      ]),
      part(box(0.05, 0.22, 0.2), hull, { p: [0, 1.12, -0.42] }),
      part(box(0.2, 0.02, 0.3), HOT, { p: [0, 0.735, -0.04], glow: 1.6, ao: 0 }),
      eye(0.22, 0, 0.96, 0.475),
    ),
  breaker: () =>
    assemble(
      track(-0.29, 0.86, 0.28),
      track(0.29, 0.86, 0.28),
      part(box(0.48, 0.28, 0.86), hull, { p: [0, 0.34, -0.04] }),
      // 氷を割る大きな刃
      both((x) =>
        part(box(0.46, 0.4, 0.06), "#9aa6b2", { p: [x * 0.18, 0.3, 0.52], r: [-0.2, x * 0.6, 0], glow: -0.6 }),
      ),
      part(box(0.34, 0.2, 0.36), hull, { p: [0, 0.57, -0.2] }),
      around(3, (a) => part(ring(0.2, 0.022, 24), ICE, { p: [0, 0.86, -0.18], r: [a * 0.5, a, 0], glow: 1.5, ao: 0 })),
      part(ball(0.1, 12, 8), "#d6f4ff", { p: [0, 0.86, -0.18], glow: 1.9, ao: 0 }),
      rod([0, 0.64, -0.18], [0, 0.78, -0.18], 0.07, 0.04, metal),
      both((x) =>
        part(cylinder(0.07, 0.09, 0.3, 6), "#bfe6f5", { p: [x * 0.24, 0.56, 0.12], r: [0.5, 0, 0], flat: true }),
      ),
      eye(0.2, 0, 0.56, -0.01),
    ),
  excavator: () =>
    assemble(
      track(-0.28, 0.8, 0.28),
      track(0.28, 0.8, 0.28),
      part(box(0.46, 0.34, 0.74), hull, { p: [0, 0.38, -0.1] }),
      part(box(0.48, 0.08, 0.2), "#d8a02a", { p: [0, 0.5, -0.2], ao: 0 }),
      // 大きな回転刃
      part(cylinder(0.33, 0.33, 0.16, 18), black, { p: [0, 0.42, 0.46], r: [0, 0, ACROSS] }),
      around(10, (a) =>
        rod(
          [0, 0.42 + Math.sin(a) * 0.3, 0.46 + Math.cos(a) * 0.3],
          [0, 0.42 + Math.sin(a) * 0.43, 0.46 + Math.cos(a) * 0.43],
          0.06,
          0.012,
          metal,
          { glow: -0.8 },
        ),
      ),
      both((x) => [
        rod([x * 0.16, 0.52, -0.1], [x * 0.14, 0.44, 0.46], 0.06, 0.05, metal, { n: 8 }),
        part(cylinder(0.09, 0.09, 0.03, 12), HOT, { p: [x * 0.1, 0.42, 0.46], r: [0, 0, ACROSS], glow: 1.4, ao: 0 }),
        part(ball(0.05, 8, 6), red, { p: [x * 0.16, 0.62, 0.05], glow: 2.3, ao: 0 }),
      ]),
      part(cylinder(0.06, 0.08, 0.3, 8), black, { p: [0.12, 0.68, -0.36] }),
    ),
  commander: () =>
    assemble(
      track(-0.3, 0.86, 0.26),
      track(0.3, 0.86, 0.26),
      part(box(0.52, 0.24, 0.88), hull, { p: [0, 0.32, 0] }),
      both((x) => part(box(0.05, 0.26, 0.9), PLATE, { p: [x * 0.4, 0.34, 0], r: [0, 0, x * 0.16], glow: -0.5 })),
      turret(0.54, 0.04, 0.27, 0.62),
      // 旗のようなアンテナと、指揮の灯
      both((x) => [
        rod([x * 0.14, 0.58, -0.28], [x * 0.2, 1.16, -0.36], 0.018, 0.01, metal),
        part(box(0.012, 0.16, 0.18), "#c22a1a", { p: [x * 0.19, 1.04, -0.45], ao: 0.2 }),
      ]),
      part(cylinder(0.13, 0.16, 0.14, 8), black, { p: [0, 0.68, -0.08], flat: true }),
      part(cylinder(0.12, 0.12, 0.04, 14), "#ff4a3a", { p: [0, 0.77, -0.08], glow: 1.8, ao: 0 }),
      eye(0.24, 0, 0.56, 0.24),
    ),

  // --- 章のボス ---
  airship: () =>
    assemble(
      part(ball(0.42, 18, 12), hull, { p: [0, 1.15, 0], s: [0.85, 0.7, 2.3], flat: true }),
      [-0.62, -0.22, 0.2, 0.6].map((z) =>
        part(ring(0.36 - Math.abs(z) * 0.13, 0.03, 26), RUST, { p: [0, 1.15, z], s: [1, 0.83, 1], ao: 0 }),
      ),
      part(box(0.34, 0.2, 0.9), black, { p: [0, 0.8, 0.02] }),
      part(box(0.36, 0.05, 0.6), HOT, { p: [0, 0.79, 0.02], glow: 1.1, ao: 0 }),
      both((x) => [
        part(box(0.5, 0.05, 0.34), hull, { p: [x * 0.52, 1.1, -0.36], r: [0, x * -0.3, 0] }),
        rod([x * 0.3, 1.05, 0.2], [x * 0.68, 1.06, 0.24], 0.05, 0.045, metal),
        part(ring(0.22, 0.04, 22), black, { p: [x * 0.76, 1.08, 0.24], r: [ACROSS, 0, 0] }),
        [0, ACROSS].map((r) =>
          part(box(0.42, 0.012, 0.05), metal, { p: [x * 0.76, 1.09, 0.24], r: [0, r + 0.4, 0], ao: 0 }),
        ),
        part(cylinder(0.09, 0.09, 0.32, 12), black, { p: [x * 0.68, 1.08, -0.42], r: [ACROSS, 0, 0] }),
        part(cylinder(0.07, 0.07, 0.02, 12), HOT, { p: [x * 0.68, 1.08, -0.59], r: [ACROSS, 0, 0], glow: 2.2, ao: 0 }),
        rod([x * 0.12, 0.74, 0.3], [x * 0.12, 0.7, 0.78], 0.045, 0.035, metal, { n: 8 }),
      ]),
      part(box(0.05, 0.44, 0.3), hull, { p: [0, 1.42, -0.74] }),
      eye(0.34, 0, 1.16, 0.93),
      eye(0.22, 0, 1.06, 0.92),
    ),
  crucible: () =>
    assemble(
      both((x) => [
        // 太い2本の脚
        part(box(0.26, 0.12, 0.5), black, { p: [x * 0.28, 0.06, 0.08 + x * 0.1] }),
        rod([x * 0.28, 0.1, x * 0.1], [x * 0.26, 0.52, 0], 0.12, 0.13, metal, { n: 8 }),
        // 腕の先は、溶けた鉄の砲
        part(box(0.24, 0.3, 0.3), hull, { p: [x * 0.56, 1.02, 0] }),
        rod([x * 0.56, 0.94, 0.02], [x * 0.58, 0.7, 0.46], 0.12, 0.13, hull, { n: 8 }),
        part(cylinder(0.1, 0.1, 0.05, 12), "#ffb04a", {
          p: [x * 0.58, 0.69, 0.48],
          r: [ACROSS + 0.5, 0, 0],
          glow: 2.4,
          ao: 0,
        }),
        rod([x * 0.2, 1.22, -0.26], [x * 0.26, 1.62, -0.36], 0.08, 0.1, black, { n: 10 }),
        part(cylinder(0.08, 0.08, 0.03, 10), HOT, { p: [x * 0.262, 1.62, -0.363], glow: 2.2, ao: 0 }),
      ]),
      part(cylinder(0.36, 0.28, 0.6, 8), hull, { p: [0, 0.88, 0], r: [0, 0.39, 0], flat: true }),
      // 胸の炉
      part(cylinder(0.2, 0.2, 0.08, 16), "#ff8a2a", { p: [0, 0.92, 0.32], r: [ACROSS, 0, 0], glow: 2.2, ao: 0 }),
      part(ring(0.21, 0.035, 20), metal, { p: [0, 0.92, 0.35], glow: -0.7 }),
      [-0.1, 0, 0.1].map((x) => part(box(0.022, 0.36, 0.03), black, { p: [x, 0.92, 0.375] })),
      part(box(0.24, 0.16, 0.24), hull, { p: [0, 1.26, 0.06] }),
      eye(0.18, 0, 1.28, 0.19),
    ),
  overlord: () =>
    assemble(
      // 浮いた輪と、4本の脚に支えられた頭脳
      part(ball(0.34, 16, 12), hull, { p: [0, 1.0, 0], s: [1, 0.85, 1.1], flat: true }),
      part(ball(0.17, 14, 10), "#ff3a5a", { p: [0, 1.0, 0.26], glow: 2.4, ao: 0 }),
      part(ring(0.2, 0.04, 24), metal, { p: [0, 1.0, 0.31], glow: -0.8 }),
      part(ring(0.62, 0.05, 40), black, { p: [0, 1.06, 0], r: [ACROSS + 0.12, 0, 0] }),
      part(ring(0.62, 0.022, 40), "#ff4a6a", { p: [0, 1.11, 0], r: [ACROSS + 0.12, 0, 0], glow: 1.8, ao: 0 }),
      around(6, (a) =>
        part(box(0.16, 0.12, 0.2), PLATE, {
          p: [Math.sin(a) * 0.62, 1.06 - Math.cos(a) * 0.07, Math.cos(a) * 0.62],
          r: [0, a, 0],
          glow: -0.5,
        }),
      ),
      around(4, (a) => {
        const [x, z] = [Math.cos(a + 0.785), Math.sin(a + 0.785)];
        return [
          rod([x * 0.24, 0.88, z * 0.24], [x * 0.66, 0.72, z * 0.66], 0.085, 0.065, metal, { n: 8 }),
          rod([x * 0.66, 0.72, z * 0.66], [x * 0.86, 0.02, z * 0.86], 0.07, 0.02, black),
          part(ball(0.09, 8, 6), RUST, { p: [x * 0.66, 0.72, z * 0.66] }),
        ];
      }),
      part(cylinder(0.05, 0.16, 0.34, 6), hull, { p: [0, 1.38, -0.06], flat: true }),
      both((x) => rod([x * 0.12, 1.2, -0.1], [x * 0.36, 1.66, -0.24], 0.035, 0.008, "#c22a1a")),
      part(ball(0.05, 8, 6), "#ff4a6a", { p: [0, 1.58, -0.06], glow: 2.2, ao: 0 }),
    ),
} satisfies Partial<Record<EnemyKind, () => BufferGeometry>>;
