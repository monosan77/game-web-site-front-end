import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// 3D の部品づくり。部品を1つの形にまとめ、色は頂点に持たせる（1種類を1回の描画でまとめて出せる）。
// glow は、正なら自分で光る強さ、負なら金属の度合い（material.ts が読む）
export type Vec = readonly [number, number, number];
export type PartOptions = {
  p?: Vec;
  r?: Vec;
  s?: number | Vec;
  glow?: number;
  // 下のほうを暗くする割合（ふもとの影）
  ao?: number;
  // 角ばらせる
  flat?: boolean;
  // 表面のでこぼこ
  rough?: number;
};
type Parts = THREE.BufferGeometry | Parts[];

const matrix = new THREE.Matrix4();
const quaternion = new THREE.Quaternion();
const euler = new THREE.Euler();

export function part(source: THREE.BufferGeometry, color: string, options: PartOptions = {}): THREE.BufferGeometry {
  const { p = [0, 0, 0], r = [0, 0, 0], s = 1, glow = 0, ao = 0.35, flat = false, rough = 0 } = options;
  let geometry = source;
  const scale: Vec = typeof s === "number" ? [s, s, s] : s;
  if (rough) {
    const at = geometry.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
      const n = 1 + (rough * (Math.sin(x * 9 + z * 5) + Math.sin(y * 11 + x * 4) + Math.sin(z * 10 - y * 6))) / 3;
      at.setXYZ(i, x * n, y * n, z * n);
    }
    geometry.computeVertexNormals();
  }
  if (geometry.index) geometry = geometry.toNonIndexed();
  if (flat) geometry.computeVertexNormals();
  const at = geometry.attributes.position;
  let low = Infinity;
  let high = -Infinity;
  for (let i = 0; i < at.count; i++) {
    low = Math.min(low, at.getY(i));
    high = Math.max(high, at.getY(i));
  }
  const colors = new Float32Array(at.count * 3);
  const { r: red, g: green, b: blue } = new THREE.Color(color);
  for (let i = 0; i < at.count; i++) {
    const k = 1 - ao + ao * ((at.getY(i) - low) / (high - low || 1));
    colors.set([red * k, green * k, blue * k], i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("glow", new THREE.BufferAttribute(new Float32Array(at.count).fill(glow), 1));
  geometry.deleteAttribute("uv");
  geometry.applyMatrix4(
    matrix.compose(new THREE.Vector3(...p), quaternion.setFromEuler(euler.set(...r)), new THREE.Vector3(...scale)),
  );
  return geometry;
}

const flatten = (parts: Parts[]): THREE.BufferGeometry[] =>
  parts.flatMap((item) => (Array.isArray(item) ? flatten(item) : [item]));
export const assemble = (...parts: Parts[]) => mergeGeometries(flatten(parts));

export const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
export const cylinder = (top: number, bottom: number, height: number, sides = 10) =>
  new THREE.CylinderGeometry(top, bottom, height, sides);
export const ball = (radius: number, width = 12, height = 9) => new THREE.SphereGeometry(radius, width, height);
export const ring = (radius: number, thickness: number, sides = 20) =>
  new THREE.TorusGeometry(radius, thickness, 6, sides);
export const dish = (points: readonly (readonly [number, number])[], sides = 14) =>
  new THREE.LatheGeometry(
    points.map(([x, y]) => new THREE.Vector2(x, y)),
    sides,
  );

// 2点をつなぐ棒（砲身・脚・支柱など）
export function rod(a: Vec, b: Vec, r1: number, r2: number, color: string, options: PartOptions & { n?: number } = {}) {
  const { n = 6, ...rest } = options;
  const from = new THREE.Vector3(...a);
  const direction = new THREE.Vector3(...b).sub(from);
  const length = direction.length();
  const { x, y, z } = new THREE.Euler().setFromQuaternion(
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()),
  );
  return part(cylinder(r2, r1, length, n), color, {
    p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    r: [x, y, z],
    ao: 0.1,
    ...rest,
  });
}

// 円の上に n 個ならべる
export const around = (n: number, make: (angle: number, index: number) => Parts): Parts[] =>
  Array.from({ length: n }, (_, i) => make((i / n) * Math.PI * 2, i));
export const both = (make: (side: 1 | -1) => Parts): Parts[] => [make(-1), make(1)];

export const COLORS = {
  // 味方: くたびれた白い装甲
  armor: "#d9d3c5",
  dark: "#4b4a48",
  orange: "#e0671c",
  black: "#1c1d20",
  metal: "#8d8a84",
  // 敵: 黒い機体と赤い目
  hull: "#34363c",
  red: "#ff3a22",
} as const;

// 乗り物の足まわり
export const track = (x: number, length: number, height: number) => [
  part(box(0.11, height * 0.8, length), COLORS.black, { p: [x, height * 0.5, 0] }),
  Array.from({ length: 7 }, (_, i) =>
    part(box(0.12, 0.02, 0.035), COLORS.metal, {
      p: [x, height * 0.93, -length / 2 + ((i + 0.5) * length) / 7],
      ao: 0,
    }),
  ),
  both((k) =>
    part(cylinder(height * 0.4, height * 0.4, 0.11), COLORS.black, {
      p: [x, height * 0.5, (k * length) / 2],
      r: [0, 0, Math.PI / 2],
    }),
  ),
];
export const wheel = (x: number, z: number, radius: number) =>
  part(cylinder(radius, radius, 0.09), COLORS.black, { p: [x, radius, z], r: [0, 0, Math.PI / 2] });
