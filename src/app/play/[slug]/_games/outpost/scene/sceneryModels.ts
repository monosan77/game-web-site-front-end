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

const { armor, dark, orange, black, metal, red } = COLORS;
const ACROSS = Math.PI / 2;

// 岩山。tint は地面に合わせた色
export const makeRock = (tint: readonly [string, string, string]) =>
  assemble(
    [
      [0, 0, 0.36, 0.9],
      [0.24, 0.12, 0.24, 0.5],
      [-0.22, 0.16, 0.2, 0.36],
    ].map(([x, z, r, h], i) =>
      part(new CylinderGeometry(r * 0.55, r, h, 7, 3), tint[i], {
        p: [x, h / 2, z],
        r: [0, i, 0.06],
        rough: 0.22,
        flat: true,
        ao: 0.5,
      }),
    ),
  );

export const makeCrates = () =>
  assemble(
    part(box(0.42, 0.26, 0.36), "#7a7c70", { p: [-0.05, 0.13, 0] }),
    part(box(0.43, 0.05, 0.1), orange, { p: [-0.05, 0.17, 0], ao: 0 }),
    part(box(0.28, 0.2, 0.26), armor, { p: [-0.08, 0.36, 0.02], r: [0, 0.3, 0] }),
    part(cylinder(0.1, 0.1, 0.32, 12), "#8a4a2a", { p: [0.28, 0.16, 0.12] }),
    part(cylinder(0.1, 0.1, 0.32, 12), metal, { p: [0.26, 0.16, -0.12] }),
  );

export const makePebble = (color: string) =>
  assemble(part(ball(0.06, 5, 4), color, { p: [0, 0.02, 0], s: [1.1, 0.7, 0.9], flat: true }));

export const makeLamp = () =>
  assemble(
    part(cylinder(0.06, 0.08, 0.05, 8), dark, { p: [0, 0.025, 0] }),
    rod([0, 0, 0], [0, 0.72, 0], 0.02, 0.016, metal),
    part(box(0.17, 0.09, 0.06), black, { p: [0, 0.74, 0.02], r: [0.5, 0, 0] }),
    part(box(0.14, 0.065, 0.02), "#fff0cf", { p: [0, 0.73, 0.06], r: [0.5, 0, 0], glow: 2.2, ao: 0 }),
  );

// 守る基地
export const makeBase = () =>
  assemble(
    part(cylinder(1.15, 1.3, 0.16, 8), dark, { p: [0, 0.08, 0], r: [0, 0.39, 0], flat: true }),
    part(ball(0.62, 18, 12), armor, { p: [-0.35, 0.16, 0], ao: 0.3 }),
    around(9, (a) =>
      part(box(0.03, 0.07, 0.16), "#ffcf87", {
        p: [-0.35 + Math.sin(a) * 0.61, 0.36, Math.cos(a) * 0.61],
        r: [0, a + ACROSS, 0],
        glow: 1.4,
        ao: 0,
      }),
    ),
    part(ring(0.5, 0.03, 28), orange, { p: [-0.35, 0.54, 0], r: [ACROSS, 0, 0], ao: 0 }),
    part(box(0.6, 0.66, 0.7), armor, { p: [0.62, 0.48, 0.05] }),
    part(box(0.5, 0.12, 0.6), dark, { p: [0.62, 0.86, 0.05] }),
    part(box(0.42, 0.1, 0.03), "#ffcf87", { p: [0.62, 0.66, 0.41], glow: 1.3, ao: 0 }),
    part(box(0.34, 0.3, 0.03), black, { p: [0.62, 0.32, 0.41] }),
    [0, 1, 2, 3].map((i) =>
      part(box(0.03, 0.25, 0.01), orange, { p: [0.5 + i * 0.08, 0.32, 0.43], r: [0, 0, 0.5], ao: 0 }),
    ),
    rod([0.75, 0.9, -0.1], [0.75, 1.75, -0.1], 0.035, 0.02, metal),
    [0.3, 0.55].map((y) => rod([0.62, 0.95 + y, -0.1], [0.88, 0.95 + y, -0.1], 0.014, 0.014, metal)),
    part(ball(0.05, 8, 6), red, { p: [0.75, 1.79, -0.1], glow: 2, ao: 0 }),
    rod([0.45, 0.9, -0.2], [0.45, 1.1, -0.2], 0.05, 0.04, dark),
    part(ball(0.2, 12, 6), armor, { p: [0.45, 1.2, -0.2], r: [0.5, 0, 0.3], s: [1, 0.35, 1] }),
    both((k) => [
      part(cylinder(0.16, 0.16, 0.6, 12), metal, { p: [k * 0.98 - (k < 0 ? 0.1 : 0), 0.3, 0.72], r: [ACROSS, 0, 0] }),
      part(cylinder(0.165, 0.165, 0.08, 12), orange, {
        p: [k * 0.98 - (k < 0 ? 0.1 : 0), 0.3, 0.72],
        r: [ACROSS, 0, 0],
        ao: 0,
      }),
    ]),
  );

// 採掘の穴。中へ降りるはしごと、ふちの柵
export const makePit = () =>
  assemble(
    part(ring(0.42, 0.045, 20), dark, { p: [0, 0.05, 0], r: [ACROSS, 0, 0], ao: 0 }),
    around(6, (a) =>
      rod(
        [Math.cos(a) * 0.43, 0, Math.sin(a) * 0.43],
        [Math.cos(a) * 0.43, 0.2, Math.sin(a) * 0.43],
        0.018,
        0.018,
        orange,
      ),
    ),
    part(ring(0.43, 0.012, 24), metal, { p: [0, 0.2, 0], r: [ACROSS, 0, 0], ao: 0 }),
    part(cylinder(0.4, 0.3, 0.02, 20), "#0b0908", { p: [0, 0.03, 0], ao: 0 }),
  );

// 盤の外に立つ、採掘のやぐら
export const makeDerrick = () =>
  assemble(
    around(4, (a) => [
      rod([Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5], [Math.cos(a) * 0.1, 2.3, Math.sin(a) * 0.1], 0.035, 0.022, metal),
      [0.5, 1.05, 1.6].map((y) => {
        const r = 0.5 - (y / 2.3) * 0.4;
        const b = a + ACROSS;
        return rod(
          [Math.cos(a) * r, y, Math.sin(a) * r],
          [Math.cos(b) * r, y + 0.25, Math.sin(b) * r],
          0.014,
          0.014,
          metal,
        );
      }),
    ]),
    rod([0, 0.1, 0], [0, 2.2, 0], 0.05, 0.05, dark),
    part(cylinder(0.05, 0.16, 0.3, 8), orange, { p: [0, 0.6, 0] }),
    part(box(0.34, 0.12, 0.34), dark, { p: [0, 2.35, 0] }),
    part(box(0.5, 0.34, 0.36), armor, { p: [0.75, 0.17, 0.1] }),
    part(ball(0.045, 8, 6), red, { p: [0, 2.46, 0], glow: 2, ao: 0 }),
  );
