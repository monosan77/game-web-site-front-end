import * as THREE from "three";
import { COLS, ROWS } from "@/app/play/[slug]/_games/outpost/constants";
import {
  makeBlock,
  makeChimney,
  makeCurb,
  makeIce,
  makeIceHole,
  makeLavaPool,
  makeSlag,
  makeSpire,
  makeVent,
} from "@/app/play/[slug]/_games/outpost/scene/biomeModels";
import { Instances } from "@/app/play/[slug]/_games/outpost/scene/instances";
import type { Look } from "@/app/play/[slug]/_games/outpost/scene/moods";
import {
  makeBase,
  makeCrates,
  makeDerrick,
  makeLamp,
  makePebble,
  makePit,
  makeRock,
} from "@/app/play/[slug]/_games/outpost/scene/sceneryModels";
import { halfSize, makeRandom, toGround, type Ground } from "@/app/play/[slug]/_games/outpost/scene/space";
import type { Terrain } from "@/app/play/[slug]/_games/outpost/scene/terrain";
import type { Stage } from "@/app/play/[slug]/_games/outpost/stages";

const MAX_LAMPS = 9;

// 土地ごとの、岩山・穴・遠くの塔の形
const FEATURES = {
  sand: { rock: makeRock, pit: makePit, tower: makeDerrick },
  snow: { rock: makeIce, pit: makeIceHole, tower: makeDerrick },
  works: { rock: makeSlag, pit: makeLavaPool, tower: makeChimney },
  citadel: { rock: makeBlock, pit: makeVent, tower: makeSpire },
} as const;

// 投光器は、道の曲がり角の外側（4つのマスの角が合うところ）に立て、砲台を置くじゃまをしない
function lampSpots(stage: Stage, terrain: Terrain, swap: boolean): Ground[] {
  const spots: Ground[] = [];
  for (const points of stage.paths) {
    for (let i = 1; i < points.length - 1; i++) {
      const [[ax, ay], [x, y], [bx, by]] = [points[i - 1], points[i], points[i + 1]];
      const at = toGround(
        {
          x: x + (Math.sign(x - ax) - Math.sign(bx - x)) * 0.46,
          y: y + (Math.sign(y - ay) - Math.sign(by - y)) * 0.46,
        },
        swap,
      );
      const free =
        terrain.roadDistance(at.x, at.z) > 0.42 && Math.hypot(at.x - terrain.base.x, at.z - terrain.base.z) > 1.4;
      if (free && spots.every((spot) => Math.hypot(spot.x - at.x, spot.z - at.z) > 1)) spots.push(at);
    }
  }
  return spots.slice(0, MAX_LAMPS);
}

// 動かない景色（岩・資材・投光器・やぐら・基地）を置く。返り値は、光らせる場所
export function placeScenery(
  scene: THREE.Scene,
  paint: THREE.Material,
  glow: THREE.Texture,
  options: { stage: Stage; look: Look; swap: boolean; terrain: Terrain },
) {
  const { stage, look, swap, terrain } = options;
  const random = makeRandom(23);
  const half = halfSize(swap);
  const solid = { shadow: true };
  const features = FEATURES[look.biome];
  const rocks = new Instances(features.rock(look.rock), paint, 150, solid);
  const crates = new Instances(makeCrates(), paint, 30, solid);
  const pits = new Instances(features.pit(), paint, 20, solid);
  const lamps = new Instances(makeLamp(), paint, MAX_LAMPS, solid);
  const pebbles = new Instances(makePebble(look.rock[1]), paint, 900);
  const derricks = new Instances(features.tower(), paint, 3, solid);
  pebbles.mesh.receiveShadow = true;
  scene.add(...[rocks, crates, pits, lamps, pebbles, derricks].map(({ mesh }) => mesh));

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const mark = stage.decor[y][x];
      if (mark === ".") continue;
      const at = toGround({ x, y }, swap);
      const turn = random() * 6;
      if (mark === "H") pits.add({ ...at, y: 0, ry: turn });
      else if (mark === "C") crates.add({ ...at, y: 0, ry: turn, scale: 1.05 });
      else rocks.add({ ...at, y: 0, ry: turn, scale: 1 + random() * 0.2 });
    }
  }

  // 盤の外の岩山。手前には置かない
  const free = (x: number, z: number, margin: number) =>
    terrain.roadDistance(x, z) > margin && Math.hypot(x - terrain.base.x, z - terrain.base.z) > 1.9;
  const wide = half.x + (swap ? 9 : 5.5);
  for (let i = 0, tries = 0; i < 46 && tries < 900; tries++) {
    const x = (random() * 2 - 1) * wide;
    const z = -half.z - 7 + random() * (half.z * 2 + 7);
    if ((Math.abs(x) < half.x + 0.6 && z > -half.z - 0.7) || !free(x, z, 1.1)) continue;
    rocks.add({
      x,
      z,
      y: terrain.heightAt(x, z) - 0.05,
      ry: random() * 6,
      scale: 1.1 + random() * (z > half.z - 2 ? 0.4 : 1.3),
    });
    i++;
  }
  for (const [x, z] of swap
    ? [
        [-half.x - 2.6, -half.z - 1.5],
        [half.x + 2.4, -half.z - 2.2],
      ]
    : [
        [-half.x + 0.6, -half.z - 2.4],
        [half.x - 0.4, -half.z - 3.6],
      ]) {
    if (free(x, z, 1.2)) derricks.add({ x, z, y: terrain.heightAt(x, z) - 0.1, ry: random() * 6, scale: 1.1 });
  }
  for (let i = 0; i < 900; i++) {
    const x = (random() * 2 - 1) * (half.x + 3);
    const z = -half.z - 4 + random() * (half.z * 2 + 6);
    if (terrain.roadDistance(x, z) < 0.46) continue;
    pebbles.add({ x, z, y: terrain.heightAt(x, z), ry: random() * 3, scale: 0.35 + random() ** 3 * 1.3 });
  }

  // 敵の中枢では、道の両わきに灯が並ぶ
  if (look.biome === "citadel") {
    const curbs = new Instances(makeCurb(), paint, 320);
    scene.add(curbs.mesh);
    for (const points of stage.paths) {
      for (let i = 1; i < points.length; i++) {
        const [a, b] = [
          toGround({ x: points[i - 1][0], y: points[i - 1][1] }, swap),
          toGround({ x: points[i][0], y: points[i][1] }, swap),
        ];
        const length = Math.hypot(b.x - a.x, b.z - a.z);
        const [dx, dz] = [(b.x - a.x) / length, (b.z - a.z) / length];
        for (let d = 0; d <= length; d += 0.5) {
          for (const side of [-0.47, 0.47]) {
            const [x, z] = [a.x + dx * d - dz * side, a.z + dz * d + dx * side];
            // 角や、道の合わさるところでは、道の上に出さない
            if (terrain.roadDistance(x, z) > 0.45) curbs.add({ x, z, y: 0.01, ry: Math.atan2(dx, dz) });
          }
        }
      }
    }
  }

  const spots = lampSpots(stage, terrain, swap);
  const pools = new Instances(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: glow,
      transparent: true,
      opacity: look.lamp[0],
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
    MAX_LAMPS + 1,
    { tinted: true, order: 1 },
  );
  scene.add(pools.mesh);
  for (const { x, z } of spots) {
    lamps.add({ x, z, y: 0, ry: 0.4 });
    pools.add({ x: x + 0.12, z: z + 0.1, y: 0.1, scale: 2.9 }, "#d99a5a");
  }
  pools.add({ ...terrain.base, y: 0.11, scale: 3.6 }, "#7a4f28");

  const base = new THREE.Mesh(makeBase(), paint);
  base.position.set(terrain.base.x, 0, terrain.base.z);
  base.scale.setScalar(0.74);
  base.castShadow = base.receiveShadow = true;
  scene.add(base);

  return [
    ...spots.map(({ x, z }) => ({ x: x + 0.02, y: 0.73, z: z + 0.08, size: 0.9 })),
    { x: terrain.base.x - 0.26, y: 0.45, z: terrain.base.z + 0.5, size: 0.9 },
    { x: terrain.base.x + 0.46, y: 0.5, z: terrain.base.z + 0.4, size: 0.7 },
  ];
}
