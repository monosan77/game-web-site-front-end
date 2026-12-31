import { CylinderGeometry } from "three";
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
} from "@/app/play/[slug]/_games/outpost/scene/kit";

// 2章から先の景色。凍土・精錬所・敵の中枢の、岩山・穴・遠くの塔の代わり
type Tint = readonly [string, string, string];
const { dark, black, metal, red } = COLORS;
const ACROSS = Math.PI / 2;

// 氷の柱。雪をかぶった岩に、とがった氷が立つ
export const makeIce = (tint: Tint) =>
  assemble(
    part(new CylinderGeometry(0.2, 0.4, 0.34, 7, 2), tint[0], { p: [0, 0.17, 0], rough: 0.2, flat: true, ao: 0.5 }),
    part(ball(0.27, 8, 5), "#eef6fb", { p: [0.02, 0.33, 0], s: [1, 0.4, 0.9], flat: true, ao: 0.2 }),
    [
      [0.03, 0.02, 0.15, 0.95, 0.08],
      [0.24, 0.1, 0.1, 0.55, -0.32],
      [-0.2, 0.12, 0.11, 0.66, 0.3],
      [-0.06, -0.22, 0.09, 0.5, 0.1],
    ].map(([x, z, r, h, lean], i) =>
      part(new CylinderGeometry(0.005, r, h, 5), tint[1 + (i % 2)], {
        p: [x, h / 2 + 0.05, z],
        r: [lean * 0.6, i, lean],
        flat: true,
        glow: 0.16,
        ao: 0.3,
      }),
    ),
  );
export const makeIceHole = () =>
  assemble(
    around(9, (a, i) =>
      part(box(0.2, 0.1, 0.13), "#e8f4fa", {
        p: [Math.cos(a) * 0.42, 0.04, Math.sin(a) * 0.42],
        r: [0.1, -a + ACROSS, i * 0.1],
        flat: true,
      }),
    ),
    part(cylinder(0.4, 0.34, 0.02, 20), "#123a55", { p: [0, 0.02, 0], ao: 0, glow: 0.35 }),
  );

// 積まれた管と鉱滓の山
export const makeSlag = (tint: Tint) =>
  assemble(
    part(new CylinderGeometry(0.16, 0.42, 0.42, 7, 2), tint[0], {
      p: [-0.06, 0.2, -0.05],
      rough: 0.25,
      flat: true,
      ao: 0.5,
    }),
    part(ball(0.07, 6, 5), "#ff6a1e", { p: [-0.1, 0.38, 0.02], glow: 1.5, ao: 0, flat: true }),
    part(cylinder(0.13, 0.13, 0.78, 12), "#6b4a3a", { p: [0.24, 0.39, 0.12] }),
    part(ring(0.135, 0.022, 16), tint[1], { p: [0.24, 0.3, 0.12], r: [ACROSS, 0, 0] }),
    part(ring(0.135, 0.022, 16), tint[1], { p: [0.24, 0.62, 0.12], r: [ACROSS, 0, 0] }),
    rod([0.24, 0.66, 0.12], [-0.2, 0.6, 0.2], 0.06, 0.06, metal, { n: 10 }),
    rod([-0.2, 0.62, 0.2], [-0.22, 0, 0.22], 0.06, 0.06, metal, { n: 10 }),
  );
export const makeLavaPool = () =>
  assemble(
    around(10, (a, i) =>
      part(box(0.19, 0.12, 0.13), i % 3 ? "#3a2b27" : "#51392f", {
        p: [Math.cos(a) * 0.42, 0.04, Math.sin(a) * 0.42],
        r: [0.15, -a + ACROSS, i * 0.15],
        flat: true,
      }),
    ),
    part(cylinder(0.39, 0.34, 0.02, 20), "#ff5a14", { p: [0, 0.03, 0], ao: 0, glow: 1.5 }),
    part(ball(0.13, 8, 4), "#ffb13a", { p: [0.08, 0.03, 0.06], s: [1.2, 0.12, 1], glow: 1.8, ao: 0 }),
  );
// 精錬所の煙突
export const makeChimney = () =>
  assemble(
    part(cylinder(0.24, 0.4, 2.7, 14), "#5b4038", { p: [0, 1.35, 0] }),
    [0.7, 1.4, 2.1, 2.62].map((y) =>
      part(ring(0.405 - y * 0.06, 0.035, 18), y > 2 ? "#c2502a" : dark, { p: [0, y, 0], r: [ACROSS, 0, 0] }),
    ),
    part(cylinder(0.2, 0.2, 0.05, 14), "#ff8a3a", { p: [0, 2.71, 0], glow: 2, ao: 0 }),
    part(box(1.1, 0.62, 0.7), "#4c3a35", { p: [0.75, 0.31, 0.1] }),
    [0.45, 0.75, 1.05].map((x) => part(box(0.18, 0.16, 0.03), "#ff9a3c", { p: [x, 0.36, 0.46], glow: 1.7, ao: 0 })),
    rod([0.3, 1.0, 0], [0.8, 0.6, 0.1], 0.09, 0.09, metal, { n: 10 }),
  );

// 敵の中枢: 角ばった鋼の塊に、光る筋
export const makeBlock = (tint: Tint) =>
  assemble(
    part(box(0.62, 0.5, 0.56), tint[0], { p: [0, 0.25, 0], ao: 0.5 }),
    part(box(0.4, 0.4, 0.36), tint[1], { p: [-0.06, 0.68, -0.04], ao: 0.3 }),
    part(box(0.16, 0.3, 0.16), tint[2], { p: [0.18, 0.62, 0.12], ao: 0.3 }),
    part(box(0.635, 0.03, 0.575), red, { p: [0, 0.4, 0], glow: 1.3, ao: 0 }),
    part(box(0.03, 0.28, 0.02), red, { p: [-0.06, 0.7, 0.15], glow: 1.6, ao: 0 }),
    rod([-0.14, 0.86, -0.1], [-0.14, 1.12, -0.1], 0.014, 0.008, metal),
  );
export const makeVent = () =>
  assemble(
    part(box(0.84, 0.07, 0.84), "#3d424d", { p: [0, 0.035, 0] }),
    part(cylinder(0.33, 0.33, 0.02, 20), "#ff3a22", { p: [0, 0.075, 0], glow: 1.1, ao: 0 }),
    [-0.24, -0.12, 0, 0.12, 0.24].map((x) => part(box(0.05, 0.04, 0.66), black, { p: [x, 0.09, 0], ao: 0 })),
  );
export const makeSpire = () =>
  assemble(
    part(cylinder(0.12, 0.42, 2.9, 4), "#343a46", { p: [0, 1.45, 0], r: [0, 0.4, 0], flat: true }),
    part(cylinder(0.02, 0.12, 0.8, 4), "#4a5160", { p: [0, 3.3, 0], r: [0, 0.4, 0], flat: true }),
    [0.7, 1.3, 1.9, 2.5].map((y) =>
      part(cylinder(0.435 - y * 0.1, 0.44 - y * 0.1, 0.035, 4), "#ff4a3a", {
        p: [0, y, 0],
        r: [0, 0.4, 0],
        glow: 1.8,
        ao: 0,
      }),
    ),
    both((x) => part(box(0.4, 0.9, 0.5), "#2c313b", { p: [x * 0.5, 0.45, 0.1] })),
    part(ball(0.05, 8, 6), red, { p: [0, 3.74, 0], glow: 2.4, ao: 0 }),
  );
// 中枢の道のふちに並ぶ灯
export const makeCurb = () =>
  assemble(
    part(box(0.1, 0.05, 0.3), "#3a3f4a", { p: [0, 0.03, 0] }),
    part(box(0.04, 0.02, 0.24), "#ff5a3a", { p: [0, 0.062, 0], glow: 1.8, ao: 0 }),
  );
