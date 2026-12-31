import * as THREE from "three";
import { COLS, ROWS } from "@/app/play/[slug]/_games/outpost/constants";
import { roadCells } from "@/app/play/[slug]/_games/outpost/logic";
import type { Look } from "@/app/play/[slug]/_games/outpost/scene/moods";
import { halfSize, makeRandom, toCell, toGround, type Ground } from "@/app/play/[slug]/_games/outpost/scene/space";
import type { Stage } from "@/app/play/[slug]/_games/outpost/stages";

// 盤の外まで続く地面。道・轍・風紋は1枚の絵に描き、起伏は形で作る
// 道が、盤の外から来る長さ（マス）
const APPROACH = 9;

export type Terrain = {
  mesh: THREE.Mesh;
  // その場所の地面の高さ
  heightAt: (x: number, z: number) => number;
  // いちばん近い道のまんなかまでの距離
  roadDistance: (x: number, z: number) => number;
  base: Ground;
};

// 守る基地の場所。盤のすぐ外に建て、となりのマスに砲台を置けるようにする
export function baseOf(stage: Stage, swap: boolean): Ground {
  const points = stage.paths[0];
  const [x, y] = points[points.length - 1];
  return toGround({ x, y: y + 1.05 }, swap);
}

function roadLines(stage: Stage, swap: boolean): Ground[][] {
  return stage.paths.map((points) => {
    const [[ax, ay], [bx, by]] = points;
    const length = Math.hypot(bx - ax, by - ay);
    const start = { x: ax + ((ax - bx) / length) * APPROACH, y: ay + ((ay - by) / length) * APPROACH };
    return [start, ...points.map(([x, y]) => ({ x, y }))].map((point) => toGround(point, swap));
  });
}

function distanceToLine(x: number, z: number, a: Ground, b: Ground) {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
}

export function createTerrain(stage: Stage, look: Look, swap: boolean, detail: number): Terrain {
  const random = makeRandom(11);
  const half = halfSize(swap);
  const size = swap ? { x: 34, z: 26, unit: 72 } : { x: 24, z: 32, unit: 80 };
  const middleZ = swap ? -1 : 0;
  const { unit } = size;
  const lines = roadLines(stage, swap);
  const base = baseOf(stage, swap);
  const roadDistance = (x: number, z: number) =>
    Math.min(...lines.flatMap((line) => line.slice(1).map((point, i) => distanceToLine(x, z, line[i], point))));

  const canvas = document.createElement("canvas");
  canvas.width = size.x * unit;
  canvas.height = size.z * unit;
  const ctx = canvas.getContext("2d");
  if (ctx) paint(ctx);

  function paint(ctx: CanvasRenderingContext2D) {
    const [width, height] = [canvas.width, canvas.height];
    const px = (x: number) => (x + size.x / 2) * unit;
    const pz = (z: number) => (z - middleZ + size.z / 2) * unit;
    const speckle = (colors: readonly string[], count: number, alpha: number, low: number, high: number) => {
      ctx.globalAlpha = alpha;
      for (let i = 0; i < count; i++) {
        ctx.fillStyle = colors[i % colors.length];
        const radius = low + random() * (high - low);
        ctx.beginPath();
        ctx.ellipse(random() * width, random() * height, radius, radius * 0.7, random() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    ctx.fillStyle = look.ground;
    ctx.fillRect(0, 0, width, height);
    speckle(look.patches, 1500, 0.13, 10, 90);
    // 風紋。鋼の床では板の継ぎ目、精錬所では赤く光るひび
    if (look.biome === "citadel") paintPanels(ctx, width, height);
    if (look.biome === "works") paintCracks(ctx, width, height);
    ctx.globalAlpha = look.biome === "citadel" ? 0 : look.biome === "works" ? 0.07 : 0.16;
    ctx.lineWidth = 2;
    for (let i = 0; i < 210; i++) {
      ctx.strokeStyle = look.ripples[i % 2];
      const y = (i / 210) * height;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 24) {
        ctx.lineTo(x, y + Math.sin(x * 0.012 + i * 0.25) * 9 + Math.sin(x * 0.04 + i) * 2);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    speckle([look.ripples[1], look.ripples[0]], 2600, 0.35, 1, 3);

    // 道。ふちを全部の道ぶん先に描き、合わさるところをなめらかにつなぐ
    ctx.lineJoin = ctx.lineCap = "round";
    const trace = (dx = 0) => {
      for (const line of lines) {
        ctx.beginPath();
        line.forEach(({ x, z }) => ctx.lineTo(px(x) + dx, pz(z) + dx));
        ctx.stroke();
      }
    };
    [1, 0.9, 0.82, 0.56, 0.5, 0.12].forEach((lineWidth, i) => {
      ctx.strokeStyle = look.road[i];
      ctx.lineWidth = lineWidth * unit;
      ctx.globalAlpha = i === 0 ? 0.3 : i === 3 ? 0.8 : 1;
      trace();
    });
    // 轍
    ctx.lineCap = "butt";
    ctx.setLineDash([3, 4]);
    ctx.lineWidth = unit * 0.11;
    ctx.strokeStyle = look.road[0];
    ctx.globalAlpha = 0.2;
    trace(-0.2 * unit);
    trace(0.2 * unit);
    ctx.setLineDash([]);

    // 敵の来る向き
    ctx.lineJoin = "miter";
    ctx.strokeStyle = "#ff5a34";
    ctx.lineWidth = unit * 0.09;
    for (const line of lines) {
      const [, a, b] = line;
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      const [dx, dz] = [(b.x - a.x) / length, (b.z - a.z) / length];
      [0.75, 1, 1.25].forEach((at, i) => {
        const [x, z] = [px(a.x + dx * at), pz(a.z + dz * at)];
        const r = unit * 0.17;
        ctx.globalAlpha = 0.4 + i * 0.25;
        ctx.beginPath();
        ctx.moveTo(x - dx * r * 0.6 - dz * r, z - dz * r * 0.6 + dx * r);
        ctx.lineTo(x + dx * r * 0.4, z + dz * r * 0.4);
        ctx.lineTo(x - dx * r * 0.6 + dz * r, z - dz * r * 0.6 - dx * r);
        ctx.stroke();
      });
    }

    // 砲台を置ける区画の、四隅の印
    const road = roadCells(stage);
    ctx.globalAlpha = look.biome === "snow" ? 0.6 : 0.42;
    ctx.strokeStyle = look.biome === "snow" ? "#3f5b72" : "#ffe2bd";
    ctx.lineWidth = 1.6;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (road.has(`${x},${y}`) || stage.decor[y][x] !== ".") continue;
        const at = toGround({ x, y }, swap);
        const [cx, cz, r, k] = [px(at.x), pz(at.z), unit * 0.44, unit * 0.1];
        for (const [sx, sz] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          ctx.beginPath();
          ctx.moveTo(cx + sx * r, cz + sz * (r - k));
          ctx.lineTo(cx + sx * r, cz + sz * r);
          ctx.lineTo(cx + sx * (r - k), cz + sz * r);
          ctx.stroke();
        }
      }
    }
    // 基地の発着場
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = "#f0e6d6";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px(base.x), pz(base.z), unit * 1.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function paintPanels(ctx: CanvasRenderingContext2D, width: number, height: number) {
    for (let y = 0; y < height; y += unit) {
      for (let x = 0; x < width; x += unit) {
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = look.patches[Math.floor(random() * look.patches.length)];
        ctx.fillRect(x + 1.5, y + 1.5, unit - 3, unit - 3);
        ctx.fillStyle = look.ripples[1];
        for (const [bx, by] of [
          [7, 7],
          [unit - 7, 7],
          [7, unit - 7],
          [unit - 7, unit - 7],
        ]) {
          ctx.globalAlpha = 0.5;
          ctx.fillRect(x + bx - 1.5, y + by - 1.5, 3, 3);
        }
      }
    }
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = look.ripples[1];
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= width; x += unit) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += unit) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  }

  function paintCracks(ctx: CanvasRenderingContext2D, width: number, height: number) {
    ctx.lineJoin = "round";
    for (let i = 0; i < 46; i++) {
      const points = [{ x: random() * width, y: random() * height }];
      let turn = random() * 6.3;
      for (let k = 0; k < 9; k++) {
        const last = points[points.length - 1];
        turn += (random() - 0.5) * 1.6;
        const length = unit * (0.15 + random() * 0.4);
        points.push({ x: last.x + Math.cos(turn) * length, y: last.y + Math.sin(turn) * length });
      }
      for (const [color, lineWidth, alpha] of [
        ["#1d1210", 9, 0.5],
        ["#d8430f", 4, 0.75],
        ["#ffb04a", 1.6, 0.9],
      ] as const) {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.beginPath();
        points.forEach(({ x, y }) => ctx.lineTo(x, y));
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  const [nx, nz] = [size.x * 6, size.z * 6];
  const geometry = new THREE.PlaneGeometry(size.x, size.z, nx, nz);
  const at = geometry.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i);
    const z = middleZ - at.getY(i);
    const outside = Math.hypot(Math.max(0, Math.abs(x) - half.x - 0.4), Math.max(0, -half.z - 0.4 - z));
    // 手前と、基地・道のまわりは低くして、盤を隠さない
    const front = 1 - Math.min(1, Math.max(0, z - half.z + 2) / 3);
    const near = Math.min(1, Math.max(0, Math.hypot(x - base.x, z - base.z) - 1.3) / 1.6);
    const distance = roadDistance(x, z);
    const gate = Math.min(1, Math.max(0, distance - 0.7) / 1.2);
    const bumps =
      0.55 + 0.45 * Math.sin(x * 1.7 + z * 0.6) * Math.cos(z * 1.3 - x * 0.5) + 0.25 * Math.sin(x * 4.1 - z * 3.3);
    const rise = look.hill * bumps * (1 - Math.exp(-outside * 0.75)) * front * near * gate;
    const { x: cx, y: cy } = toCell({ x, z }, swap);
    const pit =
      stage.decor[Math.round(cy)]?.[Math.round(cx)] === "H" &&
      Math.hypot(cx - Math.round(cx), cy - Math.round(cy)) < 0.36;
    at.setZ(i, pit ? -0.5 : distance < 0.36 ? -0.07 : 0.02 + rise + 0.03 * Math.sin(x * 2.3 + z) * Math.cos(z * 1.9));
  }
  geometry.computeVertexNormals();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = detail;
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map, roughness: 0.95 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.z = middleZ;
  mesh.receiveShadow = true;

  const heightAt = (x: number, z: number) => {
    const i = Math.round(((x + size.x / 2) / size.x) * nx);
    const j = Math.round(((z - middleZ + size.z / 2) / size.z) * nz);
    return i < 0 || j < 0 || i > nx || j > nz ? 0 : at.getZ(j * (nx + 1) + i);
  };
  return { mesh, heightAt, roadDistance, base };
}
