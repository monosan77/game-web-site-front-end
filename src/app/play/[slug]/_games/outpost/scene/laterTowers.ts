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
import type { Branch } from "@/app/play/[slug]/_games/outpost/towers";

// 2章から先で使えるようになる砲台の形
const { armor, dark, orange, black, metal, red } = COLORS;
const ACROSS = Math.PI / 2;

// 誘導弾砲: 斜め上を向いた発射筒。段階ごとに筒が増える。a は左右の大きな箱、b は長い2発
export function launcher(level: number, branch: Branch | null) {
  const tilt = 0.55;
  const tube = (x: number, y: number, radius: number, length: number, tip: string) => {
    const at = (z: number) => [x, 0.56 + y + z * Math.sin(tilt), z * Math.cos(tilt)] as const;
    return [
      rod(at(-0.2), at(length), radius, radius, armor, { n: 10 }),
      rod(at(length - 0.05), at(length + 0.015), radius * 1.16, radius * 1.16, dark, { n: 10 }),
      rod(at(length), at(length + 0.11), radius * 0.78, 0.01, tip, { n: 10, glow: 0.5 }),
    ];
  };
  return assemble(
    part(cylinder(0.12, 0.19, 0.3), dark, { p: [0, 0.3, 0] }),
    both((x) => part(box(0.05, 0.26, 0.2), metal, { p: [x * (branch === "a" ? 0.1 : 0.2), 0.5, -0.02], glow: -0.4 })),
    branch === "a"
      ? both((x) => [
          part(box(0.27, 0.27, 0.5), armor, { p: [x * 0.24, 0.64, 0.03], r: [-tilt, 0, 0] }),
          part(box(0.28, 0.06, 0.2), orange, { p: [x * 0.24, 0.73, -0.12], r: [-tilt, 0, 0], ao: 0 }),
          [-0.065, 0.065].flatMap((dx) =>
            [-0.065, 0.065].map((dy) =>
              part(cylinder(0.05, 0.05, 0.04, 10), red, {
                p: [x * 0.24 + dx, 0.78 + dy * Math.cos(tilt), 0.25 - dy * Math.sin(tilt)],
                r: [ACROSS - tilt, 0, 0],
                glow: 0.9,
                ao: 0,
              }),
            ),
          ),
        ])
      : branch === "b"
        ? [
            both((x) => tube(x * 0.13, 0.02, 0.085, 0.62, red)),
            rod([0, 0.6, -0.12], [0, 1.02, -0.2], 0.025, 0.02, metal),
            part(
              dish(
                [
                  [0.02, 0],
                  [0.17, 0.07],
                  [0.17, 0.1],
                  [0.02, 0.03],
                ],
                14,
              ),
              armor,
              { p: [0, 1.02, -0.18], r: [0.9, 0, 0] },
            ),
          ]
        : [
            (level === 1 ? [0] : level === 2 ? [-0.1, 0.1] : [-0.15, 0, 0.15]).map((x) =>
              tube(x, 0, 0.082, 0.34 + level * 0.03, orange),
            ),
            level === 3 ? part(box(0.46, 0.05, 0.1), dark, { p: [0, 0.72, 0.06], r: [-tilt, 0, 0] }) : [],
          ],
    part(box(0.08, 0.05, 0.02), "#9fe8ff", { p: [0, 0.4, 0.17], glow: 1.6, ao: 0 }),
  );
}

// 火炎放射器: 背中に燃料のタンク。段階ごとにタンクと口が大きくなる。b は細く青い炎
export function flamer(level: number, branch: Branch | null) {
  const tank = 0.065 + level * 0.018;
  const hot = branch === "b" ? "#7fc4ff" : "#ff8a2a";
  const reach = 0.44 + level * 0.04;
  const wide = branch === "a" ? 1.7 : 0.9 + level * 0.12;
  return assemble(
    part(cylinder(0.15, 0.2, 0.22, 8), dark, { p: [0, 0.27, 0], flat: true }),
    part(box(0.3, 0.2, 0.3), armor, { p: [0, 0.46, 0.02] }),
    both((x) => [
      part(cylinder(tank, tank, 0.24 + level * 0.07, 12), "#a83a1c", { p: [x * 0.13, 0.5, -0.22] }),
      part(ball(tank, 12, 6), "#a83a1c", { p: [x * 0.13, 0.62 + level * 0.035, -0.22], s: [1, 0.5, 1] }),
      part(cylinder(tank + 0.005, tank + 0.005, 0.03, 12), "#e8c07a", { p: [x * 0.13, 0.5, -0.22], ao: 0 }),
      rod([x * 0.13, 0.68, -0.18], [x * 0.09, 0.52, 0.16], 0.02, 0.02, black),
    ]),
    branch === "b"
      ? [
          rod([0, 0.47, 0.1], [0, 0.47, 0.68], 0.06, 0.03, metal, { n: 10, glow: -0.8 }),
          [0.3, 0.42, 0.54].map((z) => part(ring(0.075, 0.014, 16), "#6fb4ff", { p: [0, 0.47, z], glow: 1.5, ao: 0 })),
        ]
      : (branch === "a" ? [-0.11, 0.11] : [0]).map((x) => [
          rod([x, 0.47, 0.1], [x, 0.47, reach], 0.045, 0.045, metal, { n: 10, glow: -0.6 }),
          rod([x, 0.47, reach - 0.04], [x, 0.47, reach + 0.13], 0.05, 0.075 * wide, black, { n: 12 }),
        ]),
    part(ball(0.035, 8, 6), hot, { p: [0, 0.4, reach + 0.1], glow: 2.2, ao: 0 }),
    level > 2 || branch ? both((x) => part(box(0.04, 0.2, 0.32), dark, { p: [x * 0.18, 0.46, 0.04] })) : [],
  );
}

// 加速砲: 上下2本の長いレール。段階ごとに光る輪が増える。a はとても長い、b は2連
export function lance(level: number, branch: Branch | null) {
  const end = branch === "a" ? 1.12 : 0.62 + level * 0.06;
  const rails = (x: number) => [
    [-0.055, 0.055].map((y) =>
      part(box(0.07, 0.036, end + 0.2), metal, { p: [x, 0.52 + y, (end - 0.2) / 2], glow: -0.8, ao: 0 }),
    ),
    Array.from({ length: branch ? 4 : level + 1 }, (_, i) => {
      const z = 0.16 + (i * (end - 0.22)) / (branch ? 3 : level);
      return [
        part(box(0.13, 0.19, 0.055), dark, { p: [x, 0.52, z] }),
        part(box(0.135, 0.03, 0.03), "#8fb8ff", { p: [x, 0.62, z], glow: 1.7, ao: 0 }),
      ];
    }),
    part(box(0.03, 0.045, end), "#c8dcff", { p: [x, 0.52, end / 2], glow: 1.1, ao: 0 }),
  ];
  return assemble(
    part(cylinder(0.14, 0.2, 0.24, 8), dark, { p: [0, 0.28, 0], flat: true }),
    part(box(0.34, 0.24, 0.36), armor, { p: [0, 0.5, -0.14] }),
    part(box(0.2, 0.05, 0.2), orange, { p: [0, 0.64, -0.16], ao: 0 }),
    both((x) => [
      part(cylinder(0.06, 0.06, 0.3, 10), black, { p: [x * 0.21, 0.5, -0.16], r: [ACROSS, 0, 0] }),
      part(cylinder(0.063, 0.063, 0.05, 10), "#8fb8ff", {
        p: [x * 0.21, 0.5, -0.2],
        r: [ACROSS, 0, 0],
        glow: 1.4,
        ao: 0,
      }),
    ]),
    branch === "b" ? both((x) => rails(x * 0.1)) : rails(0),
    branch === "a" ? both((x) => rod([x * 0.1, 0.42, 0.2], [x * 0.32, 0.05, 0.4], 0.03, 0.03, dark)) : [],
  );
}

// 管制塔: 骨組みの塔に、回る皿。段階ごとに高くなる。a は大きなレーダー、b は資材の箱と着陸の印
export function relay(level: number, branch: Branch | null) {
  const top = 0.62 + level * 0.1;
  return assemble(
    around(4, (a) => {
      const [x, z] = [Math.cos(a + 0.785), Math.sin(a + 0.785)];
      return [
        rod([x * 0.24, 0.1, z * 0.24], [x * 0.09, top, z * 0.09], 0.024, 0.018, armor),
        [0.35, 0.6].map((t) => {
          const [r, b] = [0.24 - t * 0.15, a + 0.785 + ACROSS];
          const y = 0.1 + t * (top - 0.1);
          return rod([x * r, y, z * r], [Math.cos(b) * r, y, Math.sin(b) * r], 0.012, 0.012, metal);
        }),
      ];
    }),
    part(cylinder(0.14, 0.11, 0.09, 8), dark, { p: [0, top, 0], flat: true }),
    part(ring(0.135, 0.016, 20), "#8fe87a", { p: [0, top + 0.02, 0], r: [ACROSS, 0, 0], glow: 1.7, ao: 0 }),
    rod([0, top, 0], [0, top + 0.42, 0], 0.016, 0.01, metal),
    part(ball(0.03, 8, 6), "#8fe87a", { p: [0, top + 0.43, 0], glow: 2.2, ao: 0 }),
    branch === "a"
      ? [0, 2.1, 4.2].map((r) =>
          part(
            dish([
              [0.02, 0],
              [0.14, 0.035],
              [0.2, 0.1],
              [0.2, 0.13],
              [0.12, 0.06],
              [0.02, 0.03],
            ]),
            armor,
            { p: [Math.sin(r) * 0.16, top + 0.15, Math.cos(r) * 0.16], r: [1.2, r, 0] },
          ),
        )
      : [
          part(
            dish([
              [0.02, 0],
              [0.1 + level * 0.015, 0.03],
              [0.15 + level * 0.02, 0.09],
              [0.15 + level * 0.02, 0.12],
              [0.08 + level * 0.015, 0.055],
              [0.02, 0.03],
            ]),
            armor,
            { p: [0, top + 0.13, 0.05], r: [1.05, 0, 0] },
          ),
        ],
    branch === "b"
      ? [
          part(box(0.2, 0.16, 0.2), orange, { p: [0.23, 0.22, 0.14], r: [0, 0.3, 0] }),
          part(box(0.16, 0.13, 0.17), armor, { p: [-0.22, 0.2, 0.17], r: [0, -0.4, 0] }),
          part(box(0.17, 0.14, 0.17), "#7a7c70", { p: [0.05, 0.2, -0.27] }),
        ]
      : [],
  );
}
