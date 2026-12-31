import type { BufferGeometry } from "three";
import {
  around,
  assemble,
  ball,
  both,
  box,
  COLORS,
  cylinder,
  dish,
  part,
  ring,
  rod,
} from "@/app/play/[slug]/_games/outpost/scene/kit";
import { flamer, lance, launcher, relay } from "@/app/play/[slug]/_games/outpost/scene/laterTowers";
import type { Branch, TowerKind } from "@/app/play/[slug]/_games/outpost/towers";

const { armor, dark, orange, black, metal } = COLORS;
const ACROSS = Math.PI / 2;

// 台座。強くするほど、まわりの橙の印が増える。4 は進化した砲台で、光る輪が付く
export function makePad(rank: number): BufferGeometry {
  return assemble(
    part(cylinder(0.4, 0.46, 0.1, 8), dark, { p: [0, 0.05, 0], r: [0, 0.39, 0], flat: true }),
    part(cylinder(0.3, 0.33, 0.07, 8), metal, { p: [0, 0.13, 0], r: [0, 0.39, 0], flat: true }),
    around(8, (a, i) =>
      part(box(0.1, 0.05, 0.11), i < rank * 2 ? orange : "#6a675f", {
        p: [Math.sin(a) * 0.41, 0.1, Math.cos(a) * 0.41],
        r: [0, a, 0],
        ao: 0,
      }),
    ),
    rank > 3 ? part(ring(0.35, 0.018, 32), "#ffb45e", { p: [0, 0.125, 0], r: [ACROSS, 0, 0], glow: 1.6, ao: 0 }) : [],
  );
}

// 機関砲: 段階ごとに砲身が増える。a は回転する多銃身、b は長い1本
function gun(level: number, branch: Branch | null) {
  const barrels = level === 1 ? [0] : level === 2 ? [0, 1] : [0, 1, 2];
  const reach = 0.5 + level * 0.06;
  return assemble(
    part(cylinder(0.12, 0.16, 0.2), dark, { p: [0, 0.26, 0] }),
    part(box(0.36, 0.26, 0.4), armor, { p: [0, 0.47, -0.06] }),
    part(box(0.2, 0.05, 0.25), orange, { p: [0, 0.62, -0.08], ao: 0 }),
    part(box(0.07, 0.05, 0.02), "#9fe8ff", { p: [0, 0.55, 0.15], glow: 1.6, ao: 0 }),
    branch === "a"
      ? both((x) => [
          part(cylinder(0.12, 0.12, 0.2, 14), dark, { p: [x * 0.25, 0.48, 0.06], r: [ACROSS, 0, 0], ao: 0 }),
          around(6, (a) =>
            rod(
              [x * 0.25 + Math.cos(a) * 0.065, 0.48 + Math.sin(a) * 0.065, 0.1],
              [x * 0.25 + Math.cos(a) * 0.065, 0.48 + Math.sin(a) * 0.065, 0.66],
              0.021,
              0.021,
              metal,
              { glow: -0.8 },
            ),
          ),
          part(cylinder(0.1, 0.1, 0.05, 14), orange, { p: [x * 0.25, 0.48, 0.55], r: [ACROSS, 0, 0], ao: 0 }),
          part(cylinder(0.13, 0.13, 0.16, 12), black, { p: [x * 0.25, 0.48, -0.2], r: [0, 0, ACROSS] }),
        ])
      : branch === "b"
        ? [
            rod([0, 0.48, 0.1], [0, 0.48, 1.0], 0.05, 0.034, metal, { n: 10, glow: -0.8 }),
            rod([0, 0.48, 0.1], [0, 0.48, 0.42], 0.075, 0.07, armor, { n: 10 }),
            part(box(0.13, 0.1, 0.13), black, { p: [0, 0.48, 0.98] }),
            rod([0, 0.71, -0.16], [0, 0.71, 0.2], 0.05, 0.05, black, { n: 10 }),
            part(cylinder(0.042, 0.042, 0.02, 12), "#ffb45e", {
              p: [0, 0.71, 0.21],
              r: [ACROSS, 0, 0],
              glow: 2,
              ao: 0,
            }),
            both((x) => rod([x * 0.12, 0.3, -0.1], [x * 0.38, 0.1, -0.36], 0.03, 0.035, dark)),
          ]
        : both((x) => [
            part(box(0.1, 0.1 + level * 0.05, 0.28), dark, { p: [x * 0.23, 0.46, -0.05] }),
            barrels.map((j) => {
              const y = 0.47 + (j - (barrels.length - 1) / 2) * 0.095;
              return [
                rod([x * 0.12, y, 0.1], [x * 0.12, y, reach], 0.028, 0.025, black, { n: 8, glow: -0.6 }),
                part(cylinder(0.037, 0.037, 0.08, 8), metal, { p: [x * 0.12, y, reach], r: [ACROSS, 0, 0] }),
              ];
            }),
          ]),
    level === 3 && !branch
      ? [
          rod([0.1, 0.6, -0.18], [0.1, 0.8, -0.18], 0.016, 0.014, metal),
          part(
            dish(
              [
                [0.02, 0],
                [0.12, 0.05],
              ],
              10,
            ),
            armor,
            { p: [0.1, 0.8, -0.16], r: [1.1, 0, 0] },
          ),
        ]
      : [],
  );
}

// 榴弾砲: 段階ごとに太く長くなる。a は巨大な砲身、b は二またの電極
function howitzer(level: number, branch: Branch | null) {
  const k = branch === "a" ? 1.55 : 0.84 + level * 0.1;
  const end = 0.55 + level * 0.05;
  return assemble(
    part(box(0.46, 0.3, 0.42), armor, { p: [0, 0.33, -0.07] }),
    part(cylinder(0.17, 0.23, 0.24, 4), dark, { p: [0, 0.55, 0], r: [0, 0.785, 0], flat: true }),
    both((x) => [
      part(box(0.02, 0.16, 0.3), orange, { p: [x * 0.235, 0.35, -0.07], ao: 0 }),
      level > 1 ? rod([x * 0.2, 0.2, -0.1], [x * 0.38, 0.05, -0.38], 0.032, 0.032, dark) : [],
      level > 2 ? part(box(0.09, 0.2, 0.26), dark, { p: [x * 0.29, 0.36, -0.08] }) : [],
    ]),
    branch === "b"
      ? [
          both((x) => rod([x * 0.075, 0.53, 0], [x * 0.075, 0.93, 0.68], 0.045, 0.03, metal, { n: 8, glow: -0.8 })),
          [0.25, 0.5, 0.75].map((t) =>
            part(ring(0.12, 0.022, 18), "#6fdcff", {
              p: [0, 0.53 + 0.4 * t, 0.68 * t],
              r: [-0.53, 0, 0],
              glow: 1.4,
              ao: 0,
            }),
          ),
        ]
      : [
          rod([0, 0.53, 0], [0, 0.53 + 0.62 * end, end], 0.085 * k, 0.066 * k, metal, { n: 12, glow: -0.7 }),
          rod([0, 0.5, -0.06], [0, 0.7, 0.25], 0.115 * k, 0.11 * k, armor, { n: 12 }),
          rod(
            [0, 0.53 + 0.62 * (end - 0.09), end - 0.09],
            [0, 0.53 + 0.62 * (end + 0.05), end + 0.05],
            0.098 * k,
            0.098 * k,
            black,
            { n: 12 },
          ),
          branch === "a"
            ? rod([0, 0.62, 0.15], [0, 0.65, 0.2], 0.2, 0.2, orange, { n: 12 })
            : level === 3
              ? rod([0, 0.66, 0.21], [0, 0.69, 0.26], 0.14, 0.14, orange, { n: 12 })
              : [],
        ],
  );
}

// 冷却塔: 段階ごとにタンクが増える。a は四方に吹き出す口、b は青く光る柱
function cooler(level: number, branch: Branch | null) {
  const tanks = level + 1;
  const height = 0.4 + level * 0.05;
  return assemble(
    around(tanks, (a) => {
      const [x, z] = [Math.cos(a) * 0.19, Math.sin(a) * 0.19];
      return [
        part(cylinder(0.1, 0.1, height, 12), armor, { p: [x, 0.17 + height / 2, z] }),
        part(ball(0.1, 12, 6), armor, { p: [x, 0.17 + height, z], s: [1, 0.55, 1] }),
        part(cylinder(0.105, 0.105, 0.06, 12), "#5cd0ea", { p: [x, height * 0.8, z], glow: 1, ao: 0 }),
      ];
    }),
    branch === "b"
      ? [
          part(cylinder(0.09, 0.13, 0.9, 6), "#7f9dff", { p: [0, 0.62, 0], glow: 1.1, ao: 0.2, flat: true }),
          part(cylinder(0, 0.09, 0.22, 6), "#d9e2ff", { p: [0, 1.18, 0], glow: 1.6, ao: 0, flat: true }),
          [0.72, 0.95].map((y) => part(ring(0.19, 0.022, 22), metal, { p: [0, y, 0], r: [ACROSS, 0, 0], glow: -0.7 })),
        ]
      : [
          part(cylinder(0.045, 0.045, 0.95, 8), dark, { p: [0, 0.6, 0] }),
          branch === "a"
            ? [
                around(8, (a) => [
                  rod([0, 0.98, 0], [Math.cos(a) * 0.32, 0.9, Math.sin(a) * 0.32], 0.045, 0.06, armor, { n: 8 }),
                  part(ball(0.05, 8, 6), "#a8f1ff", {
                    p: [Math.cos(a) * 0.34, 0.9, Math.sin(a) * 0.34],
                    glow: 1.8,
                    ao: 0,
                  }),
                ]),
                part(ball(0.12), orange, { p: [0, 1.02, 0], s: [1, 0.7, 1] }),
              ]
            : [
                part(
                  dish([
                    [0.05, 0],
                    [0.18 + level * 0.03, 0.09],
                    [0.18 + level * 0.03, 0.12],
                    [0.05, 0.06],
                  ]),
                  dark,
                  {
                    p: [0, 0.96, 0],
                  },
                ),
                part(cylinder(0.08 + level * 0.015, 0.1, 0.03, 12), "#a8f1ff", { p: [0, 1.08, 0], glow: 1.8, ao: 0 }),
              ],
        ],
  );
}

// 電磁塔: 段階ごとに輪が増える。a は大きな集光レンズ、b は溶けた鉄の炉
function coil(level: number, branch: Branch | null) {
  const rings = level + 2;
  const top = 0.52 + rings * 0.095;
  const light = branch === "b" ? "#ff6a2a" : "#ffd9a0";
  return assemble(
    part(cylinder(0.12, 0.2, 0.28, 8), dark, { p: [0, 0.29, 0] }),
    Array.from({ length: rings }, (_, i) =>
      part(ring(0.185 - i * 0.016, 0.028, 18), i % 2 ? "#b8793e" : armor, {
        p: [0, 0.45 + i * 0.095, 0],
        r: [ACROSS, 0, 0],
        glow: i % 2 ? -0.8 : 0,
      }),
    ),
    rod([0, 0.4, 0], [0, top, 0], 0.06, 0.035, black),
    part(ball(branch ? 0.16 : 0.085 + level * 0.015, 14, 10), light, { p: [0, top + 0.09, 0], glow: 1.7, ao: 0 }),
    branch === "a"
      ? [0, 1.05, 2.1].map((r) =>
          part(ring(0.25, 0.02, 30), metal, { p: [0, top + 0.09, 0], r: [0.5, r, 0], glow: -0.9, ao: 0 }),
        )
      : around(branch === "b" ? 4 : level === 1 ? 2 : 3, (a) => [
          rod(
            [Math.cos(a) * 0.32, 0.1, Math.sin(a) * 0.32],
            [Math.cos(a) * 0.3, top - 0.2, Math.sin(a) * 0.3],
            0.027,
            0.02,
            metal,
          ),
          rod(
            [Math.cos(a) * 0.3, top - 0.2, Math.sin(a) * 0.3],
            [Math.cos(a) * 0.17, top + 0.02, Math.sin(a) * 0.17],
            0.02,
            0.012,
            branch === "b" ? orange : metal,
          ),
        ]),
  );
}

const MAKERS = { gun, howitzer, cooler, coil, launcher, flamer, lance, relay };
export const makeTower = (kind: TowerKind, level: number, branch: Branch | null) =>
  MAKERS[kind](branch ? 3 : level, branch);
// 弾が出る高さと、敵のほうを向くか
export const MUZZLE: Record<TowerKind, { height: number; reach: number; turns: boolean }> = {
  gun: { height: 0.5, reach: 0.68, turns: true },
  howitzer: { height: 0.95, reach: 0.62, turns: true },
  cooler: { height: 1.05, reach: 0, turns: false },
  coil: { height: 1.02, reach: 0, turns: false },
  launcher: { height: 0.82, reach: 0.4, turns: true },
  flamer: { height: 0.52, reach: 0.68, turns: true },
  lance: { height: 0.57, reach: 0.85, turns: true },
  relay: { height: 1.2, reach: 0, turns: false },
};
