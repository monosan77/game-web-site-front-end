import * as THREE from "three";
import {
  addPopup,
  createCanvasEffects,
  drawCanvasEffects,
  shake,
  updateCanvasEffects,
} from "@/app/play/[slug]/_games/canvasEffects";
import { COLS, ROWS } from "@/app/play/[slug]/_games/outpost/constants";
import { ENEMIES, type EnemyKind } from "@/app/play/[slug]/_games/outpost/enemies";
import {
  canBuildAt,
  statsOf,
  towerAt,
  type Battle,
  type BattleEvent,
  type Enemy,
  type Point,
  type Tower,
} from "@/app/play/[slug]/_games/outpost/logic";
import { createEffects } from "@/app/play/[slug]/_games/outpost/scene/effects";
import { BODY, makeEnemy } from "@/app/play/[slug]/_games/outpost/scene/enemyModels";
import { Instances } from "@/app/play/[slug]/_games/outpost/scene/instances";
import { assemble, box, part } from "@/app/play/[slug]/_games/outpost/scene/kit";
import {
  canUse3D,
  createGlowTexture,
  createPaint,
  createReflection,
} from "@/app/play/[slug]/_games/outpost/scene/material";
import { LOOKS } from "@/app/play/[slug]/_games/outpost/scene/moods";
import { dropQuality, readQuality } from "@/app/play/[slug]/_games/outpost/scene/quality";
import { placeScenery } from "@/app/play/[slug]/_games/outpost/scene/scenery";
import {
  halfSize,
  headingOf,
  makeRandom,
  toCell,
  toGround,
  turnToward,
} from "@/app/play/[slug]/_games/outpost/scene/space";
import { createTerrain } from "@/app/play/[slug]/_games/outpost/scene/terrain";
import { makePad, makeTower, MUZZLE } from "@/app/play/[slug]/_games/outpost/scene/towerModels";
import { createView, type Box } from "@/app/play/[slug]/_games/outpost/scene/view";
import type { Stage } from "@/app/play/[slug]/_games/outpost/stages";
import { TOWERS, type Branch, type TowerKind } from "@/app/play/[slug]/_games/outpost/towers";

export type SceneState = {
  battle: Battle;
  selected: Point | null;
  choice: TowerKind | null;
  // 前のコマからの実際の秒数と、ゲームの中で進んだ秒数（止めているあいだは 0）
  delta: number;
  moved: number;
};

export type BattleScene = {
  show: (event: BattleEvent) => void;
  render: (state: SceneState) => void;
  // 画面の上の場所（px）から、押したマスを求める
  pick: (left: number, top: number, battle: Battle) => Point | null;
  // その場所の地面のマス（砲台の高さを考えない。運んでいる砲台を置く先に使う）
  cellAt: (left: number, top: number) => Point | null;
  // マスの画面の上の場所（px）と、1マスの大きさ
  where: (cell: Point) => Point & { unit: number };
  // 見る場所の移動と拡大
  view: ReturnType<typeof createView>;
  dispose: () => void;
};

type Options = {
  stage: Stage;
  swap: boolean;
  // 画面のふちから、重ねた部品に隠れる幅（px）
  insets: Box;
  // はじめに画面のまんなかに見せるマス
  focus: Point;
  // 大きさや見る場所が変わって落ち着いたとき、各マスの画面の上の場所（px）を知らせる
  onLayout: (positions: Point[][]) => void;
  // 描く場所を失った（ほかのアプリに切り替えたときなど）。作り直してもらう
  onLost: () => void;
};

// カメラの傾き（真上からの角度）
const TILT = 0.6;
const TOWER_SCALE = 1.1;
const ENEMY_KINDS = Object.keys(ENEMIES) as EnemyKind[];
const GOOD = "#8fd46a";
const WARN = "#ffc14d";
const BAD = "#ff5a3c";
const towerKey = (kind: TowerKind, level: number, branch: Branch | null) => `${kind}/${level}/${branch ?? ""}`;

function selectionFrame() {
  const [r, k, w] = [0.47, 0.17, 0.035];
  return assemble(
    [-1, 1].flatMap((x) =>
      [-1, 1].flatMap((z) => [
        part(box(k, 0.03, w), "#ffffff", { p: [x * (r - k / 2), 0, z * r] }),
        part(box(w, 0.03, k), "#ffffff", { p: [x * r, 0, z * (r - k / 2)] }),
      ]),
    ),
  );
}

// 戦場を3D で描く。host の中に、3D の絵と、体力の棒・数字を重ねる絵を入れる。描けないブラウザでは null
export function createBattleScene(
  host: HTMLElement,
  { stage, swap, insets, focus, onLayout, onLost }: Options,
): BattleScene | null {
  if (!canUse3D()) return null;
  const canvas = document.createElement("canvas");
  const overlay = document.createElement("canvas");
  for (const layer of [canvas, overlay]) {
    layer.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
    layer.setAttribute("aria-hidden", "true");
    host.append(layer);
  }
  const ctx = overlay.getContext("2d");
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch {
    canvas.remove();
    overlay.remove();
    return null;
  }

  const look = LOOKS[stage.mood];
  const half = halfSize(swap);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = look.exposure;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(look.haze);
  const fog = new THREE.Fog(look.haze, 10, 60);
  scene.fog = fog;
  const reflection = createReflection(renderer);
  scene.environment = reflection.texture;
  scene.environmentIntensity = look.shine;

  scene.add(new THREE.HemisphereLight(...look.sky));
  const sun = new THREE.DirectionalLight(...look.sun);
  sun.position.set(...look.sunAt).multiplyScalar(1.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, {
    left: -half.x - 3.5,
    right: half.x + 3.5,
    top: half.z + 3.5,
    bottom: -half.z - 3.5,
    near: 1,
    far: 34,
  });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 4;
  const rim = new THREE.DirectionalLight(...look.rim);
  rim.position.set(5, 4, -7);
  scene.add(sun, rim);

  const paint = createPaint();
  const ghost = createPaint({ transparent: true, opacity: 0.6, depthWrite: false });
  const glow = createGlowTexture();
  const terrain = createTerrain(stage, look, swap, Math.min(4, renderer.capabilities.getMaxAnisotropy()));
  scene.add(terrain.mesh);
  const lights = placeScenery(scene, paint, glow, { stage, look, swap, terrain });

  const flat = (color: string, opacity: number) =>
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    });
  const square = new THREE.PlaneGeometry(0.88, 0.88).rotateX(-Math.PI / 2);
  const cellPaint = flat("#ffd08a", 0.24);
  const cells = new Instances(square, cellPaint, COLS * ROWS, { order: 1 });
  const frame = new THREE.Mesh(selectionFrame(), flat("#ffffff", 1));
  frame.renderOrder = 2;
  const rangeFill = new THREE.Mesh(new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2), flat("#ffffff", 0.13));
  const rangeEdge = new THREE.Mesh(new THREE.RingGeometry(0.975, 1, 96).rotateX(-Math.PI / 2), flat("#ffffff", 0.95));
  rangeFill.renderOrder = rangeEdge.renderOrder = 2;
  // 効いている状態（遅い・弱体・溶解）を、敵の足もとの輪の色で見せる
  const marks = new Instances(new THREE.RingGeometry(0.76, 1, 28).rotateX(-Math.PI / 2), flat("#ffffff", 0.85), 240, {
    tinted: true,
    order: 2,
  });
  const shells = new Instances(
    new THREE.SphereGeometry(1, 10, 8),
    new THREE.MeshStandardMaterial({ color: "#2a2725", roughness: 0.4, metalness: 0.6 }),
    60,
    { shadow: true },
  );
  const tracers = new Instances(
    new THREE.BoxGeometry(0.045, 0.045, 0.4),
    new THREE.MeshBasicMaterial({ color: "#ffe9b0", toneMapped: false }),
    160,
  );
  const frosts = new Instances(
    new THREE.OctahedronGeometry(0.09),
    new THREE.MeshBasicMaterial({ color: "#c8f6ff", toneMapped: false }),
    60,
  );
  scene.add(...[cells, marks, shells, tracers, frosts].map(({ mesh }) => mesh), frame, rangeFill, rangeEdge);

  const enemies = Object.fromEntries(
    ENEMY_KINDS.map((kind) => [kind, new Instances(makeEnemy(kind), paint, 140, { shadow: true, tinted: true })]),
  ) as Record<EnemyKind, Instances>;
  scene.add(...Object.values(enemies).map(({ mesh }) => mesh));
  const pads = [1, 2, 3, 4].map((rank) => new Instances(makePad(rank), paint, COLS * ROWS, { shadow: true }));
  scene.add(...pads.map(({ mesh }) => mesh));
  // 砲台の形は、はじめて使うときに作る
  const bodies = new Map<string, Instances>();
  const bodyOf = (kind: TowerKind, level: number, branch: Branch | null) => {
    const key = towerKey(kind, level, branch);
    let body = bodies.get(key);
    if (!body) {
      body = new Instances(makeTower(kind, level, branch), paint, COLS * ROWS, { shadow: true });
      bodies.set(key, body);
      scene.add(body.mesh);
    }
    return body;
  };
  const preview = new THREE.Mesh(new THREE.BufferGeometry(), ghost);
  const previewPad = new THREE.Mesh(makePad(1), ghost);
  preview.visible = previewPad.visible = false;
  preview.renderOrder = previewPad.renderOrder = 3;
  scene.add(preview, previewPad);
  let previewKind: TowerKind | null = null;

  const effects = createEffects(scene, glow);
  const texts = createCanvasEffects();

  // 奥と左右を流れる砂ぼこり
  const random = makeRandom(7);
  const dust = new Instances(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: glow,
      color: look.dust[0],
      transparent: true,
      opacity: look.dust[1],
      depthWrite: false,
      fog: false,
    }),
    look.dust[2],
    { order: 4 },
  );
  scene.add(dust.mesh);
  const drift = half.x + 7;
  const clouds = Array.from({ length: look.dust[2] }, (_, i) => ({
    x: random() * drift * 2,
    y: 0.8 + random() * 1.2,
    z: i % 4 ? -half.z - 1.5 - random() * 4 : half.z + 1.3 + random() * 1.5,
    size: 4 + random() * 5,
    tall: 0.3 + random() * 0.2,
    speed: 0.1 + random() * 0.2,
  }));

  // カメラ。盤と基地が、重ねた部品に隠れない範囲にちょうど収まるところまで下がる。
  // 見る場所の移動と拡大は、その絵を切り取る窓（setViewOffset）を動かして行う
  const camera = new THREE.PerspectiveCamera(20, 1, 5, 110);
  const home = new THREE.Vector3();
  const view = createView();
  let quality = readQuality();
  let width = 0;
  let height = 0;
  const projected = new THREE.Vector3();
  const toScreen = (x: number, y: number, z: number): Point => {
    projected.set(x, y, z).project(camera);
    return { x: ((projected.x + 1) / 2) * width, y: ((1 - projected.y) / 2) * height };
  };
  const unitSize = () => toScreen(0.5, 0, 0).x - toScreen(-0.5, 0, 0).x;
  const where = (cell: Point) => {
    const at = toGround(cell, swap);
    return { ...toScreen(at.x, 0, at.z), unit: unitSize() };
  };
  // 窓を、いま見る場所に合わせる。変わったら true
  let shown = "";
  let reported = false;
  const moveWindow = () => {
    const { x, y, zoom } = view.offset();
    const key = `${x},${y},${zoom},${width},${height}`;
    if (key === shown) return false;
    shown = key;
    reported = false;
    camera.setViewOffset(width * zoom, height * zoom, x, y, width, height);
    return true;
  };
  const { base } = terrain;
  const corners: [number, number, number][] = [
    [-half.x, 0, half.z],
    [half.x, 0, half.z],
    [-half.x, 0.3, -half.z],
    [half.x, 0.3, -half.z],
    [base.x - 0.7, 0, base.z + 0.8],
    [base.x + 0.8, 0, base.z + 0.8],
    [base.x + 0.5, 1.3, base.z],
  ];
  const aim = (distance: number, center: number) => {
    camera.position.set(0, Math.cos(TILT) * distance, Math.sin(TILT) * distance + center);
    camera.lookAt(0, 0, center);
    camera.updateMatrixWorld();
  };
  const fit = () => {
    width = host.clientWidth;
    height = host.clientHeight;
    if (width === 0 || height === 0) return;
    const ratio = Math.min(window.devicePixelRatio || 1, [2, 1.5, 1, 1][quality]);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = quality < 3;
    paint.needsUpdate = (terrain.mesh.material as THREE.Material).needsUpdate = true;
    const sharp = Math.min(window.devicePixelRatio || 1, 2);
    overlay.width = Math.round(width * sharp);
    overlay.height = Math.round(height * sharp);
    ctx?.setTransform(sharp, 0, 0, sharp, 0, 0);
    camera.clearViewOffset();
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const safe = {
      left: insets.left,
      top: insets.top,
      right: width - insets.right,
      bottom: height - insets.bottom,
    };
    // 使える範囲の、画面に対する割合
    const [marginX, marginY] = [
      Math.max(0.2, (safe.right - safe.left) / width),
      Math.max(0.2, (safe.bottom - safe.top) / height),
    ];
    let best = { distance: 90, center: 0 };
    for (let distance = 14; distance < 90; distance += 0.2) {
      let found: { center: number; reach: number } | null = null;
      for (let center = -2; center < 2.5; center += 0.1) {
        aim(distance, center);
        let [reachX, reachY] = [0, 0];
        for (const corner of corners) {
          projected.set(...corner).project(camera);
          reachX = Math.max(reachX, Math.abs(projected.x) / marginX);
          reachY = Math.max(reachY, Math.abs(projected.y) / marginY);
        }
        if (reachX <= 1 && reachY <= 1 && (!found || reachY < found.reach)) found = { center, reach: reachY };
      }
      if (found) {
        best = { distance, center: found.center };
        break;
      }
    }
    aim(best.distance, best.center);
    const points = corners.map((corner) => toScreen(...corner));
    const [xs, ys] = [points.map(({ x }) => x), points.map(({ y }) => y)];
    view.resize(
      { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) },
      safe,
      unitSize(),
      where(focus),
    );
    home.copy(camera.position);
    shown = "";
    moveWindow();
    fog.near = best.distance + half.z + 0.5;
    fog.far = best.distance + half.z + 16;
  };
  const observer = new ResizeObserver(fit);
  observer.observe(host);
  fit();

  let disposed = false;
  canvas.addEventListener("webglcontextlost", (event) => {
    if (disposed) return;
    event.preventDefault();
    onLost();
  });

  // 向きは、なめらかに変える
  const enemyTurn = new WeakMap<Enemy, number>();
  const towerTurn = new WeakMap<Tower, number>();
  const enemyAt = (enemy: Enemy) => {
    const at = toGround(enemy, swap);
    // 重ならないよう、少しだけ左右にずらして歩かせる
    const side = ENEMIES[enemy.kind].boss ? 0 : (((enemy.id * 37) % 11) / 10 - 0.5) * 0.24;
    const heading = headingOf(enemy.dir, swap);
    return { x: at.x + Math.cos(heading) * side, z: at.z - Math.sin(heading) * side, heading };
  };
  const heightOf = (kind: EnemyKind) => (ENEMIES[kind].flying ? 1 : kind === "fortress" ? 0.8 : 0.35);
  const muzzleOf = (kind: TowerKind, from: Point, to: Point) => {
    const at = toGround(from, swap);
    const { height: y, reach } = MUZZLE[kind];
    const heading = headingOf({ x: to.x - from.x, y: to.y - from.y }, swap);
    return new THREE.Vector3(at.x + Math.sin(heading) * reach, y, at.z + Math.cos(heading) * reach);
  };

  let time = 0;
  // 止めているあいだも進む時計（区画の点滅など）
  let clock = 0;
  let hurt = 9;
  let slowTime = 0;
  let frames = 0;

  // 数字は、見る場所を動かしてもその場に残るように、1倍の絵の上の場所で持つ
  type PopupStyle = { color: string; size: number; life?: number };
  const popup = (x: number, y: number, z: number, text: string, style: PopupStyle) => {
    const at = view.toPicture(toScreen(x, y, z));
    addPopup(texts, at.x, at.y, text, { ...style, size: style.size / view.offset().zoom });
  };

  const show = (event: BattleEvent) => {
    if (event.type === "fire") {
      const muzzle = muzzleOf(event.kind, event.from, event.to);
      if (event.kind === "coil") {
        const at = toGround(event.to, swap);
        const top = event.branch ? 1.1 : 1;
        effects.beam(
          new THREE.Vector3(muzzle.x, top, muzzle.z),
          new THREE.Vector3(at.x, 0.4, at.z),
          event.branch === "a" ? "ray" : event.branch === "b" ? "molten" : "arc",
          event.branch === "a" ? 0.34 : 0.22,
        );
        effects.flash(muzzle.x, top, muzzle.z, 1.3, "#ffc46a", 0.16);
      } else if (event.kind !== "cooler") {
        const big = event.kind === "howitzer";
        effects.flash(muzzle.x, muzzle.y, muzzle.z, big ? 1.5 : 0.8, "#ffb04a", big ? 0.16 : 0.07);
        if (big) effects.smoke(muzzle.x, muzzle.y, muzzle.z, "#b3a493", 5, 0.5, 0.09);
      }
    } else if (event.type === "blast") {
      const { x, z } = toGround(event.at, swap);
      effects.flash(x, 0.35, z, event.radius * 3.2, event.stun ? "#7fd4ff" : "#ff9a3c", 0.2);
      effects.wave(x, 0.14, z, event.radius, event.stun ? "#7fd4ff" : "#ff9a4a");
      effects.burst(x, 0.2, z, "#ffb04a", 10, 2.6, 0.05);
      effects.smoke(x, 0.2, z, "#6b5a4d", 8, event.radius * 0.9);
    } else if (event.type === "frost" || event.type === "aura") {
      const { x, z } = toGround(event.at, swap);
      effects.wave(
        x,
        event.type === "aura" ? 0.3 : 0.14,
        z,
        event.radius,
        "#6fdcff",
        event.type === "aura" ? 0.5 : 0.4,
      );
      if (event.type === "frost") effects.burst(x, 0.3, z, "#d4f8ff", 7, 1.3, 0.035);
    } else if (event.type === "hit") {
      const { x, z } = toGround(event.at, swap);
      const hot = event.kind === "coil";
      effects.burst(x, 0.4, z, hot ? "#ffd27a" : "#ffe9c0", hot ? 6 : 3, 1.4, 0.03);
    } else if (event.type === "die") {
      const { x, z } = toGround(event.at, swap);
      const { boss } = ENEMIES[event.kind];
      const y = heightOf(event.kind);
      effects.flash(x, y, z, boss ? 7 : 1.7, "#ff8a3a", boss ? 0.5 : 0.18);
      effects.burst(x, y, z, "#ff8a3a", boss ? 60 : 8, boss ? 4.5 : 2, boss ? 0.09 : 0.045);
      effects.burst(x, y, z, "#2c2d31", boss ? 40 : 6, boss ? 3.5 : 1.8, boss ? 0.12 : 0.06);
      effects.smoke(x, y, z, "#5d5148", boss ? 34 : 5, boss ? 2 : 0.5, boss ? 0.3 : 0.12);
      if (boss) {
        effects.wave(x, 0.2, z, 4, "#ff8a3a", 0.8);
        shake(texts, 0.3, 0.6);
      }
      popup(x, y + 0.3, z, `+${event.gold}`, { color: "#ffd98a", size: boss ? 24 : 13 });
    } else if (event.type === "heal") {
      const { x, z } = toGround(event.at, swap);
      effects.wave(x, 0.2, z, event.radius, "#3fdc7c", 0.6);
    } else if (event.type === "summon") {
      const { x, z } = toGround(event.at, swap);
      effects.wave(x, 0.2, z, 1.3, "#ff4a2a", 0.6);
    } else if (event.type === "leak") {
      hurt = 0;
      shake(texts, 0.14, 0.3);
      effects.burst(base.x, 0.6, base.z - 0.4, "#ff5a34", 14, 2.4, 0.05);
      popup(base.x, 1.2, base.z, `-${event.damage}`, { color: "#ff9a86", size: 22, life: 1 });
    }
  };

  const drawTowers = (battle: Battle, moved: number) => {
    for (const layer of [...pads, ...bodies.values()]) layer.clear();
    for (const tower of battle.towers) {
      const { kind, level, branch, recoil } = tower;
      const at = toGround(tower, swap);
      const goal = headingOf({ x: Math.cos(tower.angle), y: Math.sin(tower.angle) }, swap);
      const heading = MUZZLE[kind].turns
        ? turnToward(towerTurn.get(tower) ?? goal, goal, moved > 0 ? moved * 16 : 0)
        : 0;
      towerTurn.set(tower, heading);
      const kick = (recoil / 0.18) * (kind === "howitzer" ? 0.11 : kind === "gun" ? 0.05 : 0);
      pads[(branch ? 4 : level) - 1].add({ ...at, y: 0, scale: TOWER_SCALE });
      bodyOf(kind, level, branch).add({
        x: at.x - Math.sin(heading) * kick,
        z: at.z - Math.cos(heading) * kick,
        y: 0,
        ry: heading,
        scale: TOWER_SCALE,
      });
      if (kind === "cooler" || kind === "coil") {
        const color =
          kind === "cooler" ? (branch === "b" ? "#6f7fff" : "#38b8d8") : branch === "b" ? "#ff5a1e" : "#ffae5a";
        const pulse = 1.15 + Math.sin(time * 2 + tower.id) * 0.1 + (recoil / 0.18) * 0.5;
        effects.halos.face(at.x, branch ? 1.1 : 1, at.z, pulse * (branch ? 1.3 : 1), camera, color, 0.55);
      }
    }
  };

  const drawEnemies = (battle: Battle, moved: number) => {
    for (const layer of [...Object.values(enemies), marks]) layer.clear();
    for (const enemy of battle.enemies) {
      const { kind } = enemy;
      const { flying, boss } = ENEMIES[kind];
      const { x, z, heading: goal } = enemyAt(enemy);
      const heading = turnToward(enemyTurn.get(enemy) ?? goal, goal, moved * 9);
      enemyTurn.set(enemy, heading);
      const { scale, eye } = BODY[kind];
      const pace = (enemy.stunLeft > 0 ? 0 : time) * (enemy.slowLeft > 0 ? 0.6 : 1) + enemy.id * 0.7;
      const legs = kind === "strider" || kind === "crawler" ? 11 : kind === "fortress" ? 3.2 : 0;
      const bob = flying ? Math.sin(pace * 2.2) * 0.06 : legs ? Math.abs(Math.sin(pace * legs)) * 0.05 : 0;
      const roll = flying ? Math.sin(pace * 2.2) * 0.1 : legs ? Math.sin(pace * legs) * 0.05 : 0;
      // 当たった直後は明るく、効いている状態は色で見せる（ボスは黒い機体を保ち、足もとの輪だけにする）
      const slowed = enemy.slowLeft > 0 && !boss;
      const tint = slowed ? "#bfe4ff" : enemy.meltLeft > 0 && !boss ? "#ffb27a" : "#ffffff";
      const strength = enemy.flash > 0 ? 5 : slowed ? 1.9 : 1.5;
      enemies[kind].add(
        { x, z, y: bob - (flying ? 0 : 0.05), ry: heading, rx: flying ? 0.12 : 0, rz: roll, scale },
        tint,
        strength,
      );
      const eyeY = flying ? 0.95 : heightOf(kind);
      effects.halos.face(x + Math.sin(heading) * 0.2, eyeY, z + Math.cos(heading) * 0.2, eye, camera, "#ff3a22", 0.6);
      const radius = boss ? 1.1 : 0.3 + ENEMIES[kind].size * 0.35;
      const states = [
        [enemy.slowLeft, "#6fdcff"],
        [enemy.weakenLeft, "#8f8cff"],
        [enemy.meltLeft, "#ff7a2a"],
      ] as const;
      states
        .filter(([left]) => left > 0)
        .forEach(([, color], i) => marks.add({ x, z, y: 0.09 + i * 0.01, scale: radius + i * 0.1 }, color));
    }
  };

  const drawShots = (battle: Battle, moved: number) => {
    for (const layer of [shells, tracers, frosts]) layer.clear();
    for (const shot of battle.shots) {
      const start = muzzleOf(shot.kind, shot.from, shot.goal);
      const goal = toGround(shot.goal, swap);
      const total = Math.hypot(shot.goal.x - shot.from.x, shot.goal.y - shot.from.y) || 1;
      const t = Math.max(0, 1 - Math.hypot(shot.goal.x - shot.x, shot.goal.y - shot.y) / total);
      const [x, z] = [start.x + (goal.x - start.x) * t, start.z + (goal.z - start.z) * t];
      const endY = heightOf(shot.target.kind);
      const y = start.y + (endY - start.y) * t;
      if (shot.kind === "gun") {
        const flatway = Math.hypot(goal.x - start.x, goal.z - start.z);
        tracers.add({
          x,
          y,
          z,
          ry: Math.atan2(goal.x - start.x, goal.z - start.z),
          rx: Math.atan2(start.y - endY, flatway),
        });
      } else if (shot.kind === "howitzer") {
        const lift = Math.sin(t * Math.PI) * 1.1;
        shells.add({ x, y: y + lift, z, scale: 0.1 });
        if (moved > 0) effects.particle({ x, y: y + lift, z, color: "#a2917f", size: 0.06, life: 0.35 });
      } else {
        const lift = Math.sin(t * Math.PI) * 0.3;
        frosts.add({ x, y: y + lift, z, ry: time * 9 });
        effects.halos.face(x, y + lift, z, 0.6, camera, "#38b8d8", 0.8);
      }
    }
  };

  const drawSelection = ({ battle, selected, choice }: SceneState) => {
    cells.clear();
    const tower = selected && towerAt(battle, selected.x, selected.y);
    frame.visible = selected !== null;
    const planned = selected && !tower ? choice : null;
    preview.visible = previewPad.visible = planned !== null;
    const kind = tower ? tower.kind : planned;
    rangeFill.visible = rangeEdge.visible = kind !== null;
    // 砲台を選んだら（または空いた区画を選んだら）、置ける区画を光らせる
    if (choice || (selected && !tower)) {
      cellPaint.opacity = choice ? 0.32 + 0.13 * Math.sin(clock * 4.5) : 0.2;
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          if (canBuildAt(battle, x, y)) cells.add({ ...toGround({ x, y }, swap), y: 0.07 });
        }
      }
    }
    if (!selected) return;
    const at = toGround(selected, swap);
    frame.position.set(at.x, 0.1, at.z);
    if (planned) {
      if (previewKind !== planned) {
        preview.geometry.dispose();
        preview.geometry = makeTower(planned, 1, null);
        previewKind = planned;
      }
      preview.position.set(at.x, 0, at.z);
      previewPad.position.copy(preview.position);
      preview.rotation.y = MUZZLE[planned].turns ? headingOf({ x: 0, y: -1 }, swap) : 0;
    }
    if (kind) {
      const { range } = statsOf(battle, tower ?? { kind, level: 1, branch: null });
      for (const [mesh, y] of [
        [rangeFill, 0.115],
        [rangeEdge, 0.12],
      ] as const) {
        mesh.position.set(at.x, y, at.z);
        mesh.scale.setScalar(range);
        mesh.material.color.set(TOWERS[kind].color);
      }
    }
  };

  // 画面の外で基地に近づいた敵を、ふちの矢印で知らせる。基地に入られたら、画面のふちを赤く光らせる
  const drawAlarms = (battle: Battle, ctx: CanvasRenderingContext2D) => {
    const safe = view.safe();
    for (const enemy of battle.enemies) {
      if (enemy.distance < enemy.route.total * 0.7) continue;
      const { x, z } = enemyAt(enemy);
      const at = toScreen(x, 0.3, z);
      if (at.x > 0 && at.x < width && at.y > 0 && at.y < height) continue;
      const left = Math.min(safe.right - 14, Math.max(safe.left + 14, at.x));
      const top = Math.min(safe.bottom - 14, Math.max(safe.top + 14, at.y));
      ctx.save();
      ctx.translate(left, top);
      ctx.rotate(Math.atan2(at.y - top, at.x - left));
      ctx.globalAlpha = 0.7 + 0.3 * Math.sin(clock * 9);
      ctx.fillStyle = "#ff5a34";
      ctx.strokeStyle = "#1b1a18";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(13, 0);
      ctx.lineTo(-8, -11);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-8, 11);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }
    if (hurt < 0.6) {
      ctx.globalAlpha = 1 - hurt / 0.6;
      ctx.strokeStyle = "#ff3a22";
      ctx.lineWidth = 10;
      ctx.strokeRect(0, 0, width, height);
    }
    ctx.globalAlpha = 1;
  };

  // 体力の棒・気絶の印・増えた資材の数字。3D の上に、くっきり重ねる
  const drawOverlay = (battle: Battle) => {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    const unit = unitSize();
    for (const enemy of battle.enemies) {
      const { boss } = ENEMIES[enemy.kind];
      const { x, z } = enemyAt(enemy);
      const at = toScreen(x, BODY[enemy.kind].top * BODY[enemy.kind].scale, z);
      if (enemy.hp < enemy.maxHp || boss) {
        const [w, h] = boss ? [unit * 1.7, 6] : [Math.max(18, unit * 0.6), 3.5];
        const rate = Math.max(0, enemy.hp / enemy.maxHp);
        ctx.fillStyle = "rgba(15, 13, 11, 0.85)";
        ctx.fillRect(at.x - w / 2 - 1, at.y - 1, w + 2, h + 2);
        ctx.fillStyle = rate > 0.5 ? GOOD : rate > 0.25 ? WARN : BAD;
        ctx.fillRect(at.x - w / 2, at.y, Math.max(1.5, w * rate), h);
      }
      if (enemy.stunLeft > 0) {
        // 気絶: 頭の上で火花が散る
        ctx.strokeStyle = "#9fe4ff";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          const left = at.x + (i - 1) * unit * 0.24;
          const lift = Math.sin(time * 18 + i * 2) * 2;
          ctx.moveTo(left - 2.5, at.y - 11 + lift);
          ctx.lineTo(left + 1.5, at.y - 8 + lift);
          ctx.lineTo(left - 1.5, at.y - 6 + lift);
          ctx.lineTo(left + 2.5, at.y - 3 + lift);
        }
        ctx.stroke();
      }
    }
    const { x, y, zoom } = view.offset();
    ctx.save();
    ctx.translate(-x, -y);
    ctx.scale(zoom, zoom);
    drawCanvasEffects(ctx, texts);
    ctx.restore();
    drawAlarms(battle, ctx);
  };

  // 重い端末では、細かさ → 影の順に自動で軽くする。開いた直後の準備のもたつきは数えない
  const watchSpeed = (delta: number) => {
    if (delta >= 0.25) return;
    slowTime += delta;
    frames++;
    if (slowTime < 3) return;
    if (time > 4 && frames / slowTime < 42) {
      const next = dropQuality(quality);
      if (next !== quality) {
        quality = next;
        fit();
      }
    }
    slowTime = 0;
    frames = 0;
  };

  const render = (state: SceneState) => {
    if (width === 0) return;
    const { battle, delta, moved } = state;
    time += moved;
    clock += delta;
    hurt += moved;
    effects.update(Math.min(moved, 0.1));
    updateCanvasEffects(texts, moved > 0 ? Math.min(delta * 2, moved) : 0);
    view.step(delta);
    const moving = moveWindow();
    camera.position.copy(home);
    if (texts.shakeTime > 0 && moved > 0) {
      const strength = texts.shakeStrength * (texts.shakeTime / texts.shakeDuration);
      camera.position.x += (Math.random() * 2 - 1) * strength;
      camera.position.z += (Math.random() * 2 - 1) * strength;
    }
    camera.updateMatrixWorld();

    effects.halos.clear();
    for (const { x, y, z, size } of lights) effects.halos.face(x, y, z, size, camera, "#ffcf8f", 0.5 * look.lamp[1]);
    if (hurt < 0.6) effects.halos.face(base.x, 0.7, base.z + 0.3, 4.5, camera, "#ff3a22", 1 - hurt / 0.6);
    drawTowers(battle, moved);
    drawEnemies(battle, moved);
    drawShots(battle, moved);
    drawSelection(state);
    effects.draw(camera);
    dust.clear();
    for (const cloud of clouds) {
      const x = ((cloud.x + time * cloud.speed) % (drift * 2)) - drift;
      dust.face(x, cloud.y, cloud.z, cloud.size, camera, "#ffffff", 1, cloud.tall);
    }
    renderer.render(scene, camera);
    drawOverlay(battle);
    if (!moving && !reported) {
      reported = true;
      onLayout(Array.from({ length: ROWS }, (_, y) => Array.from({ length: COLS }, (_, x) => where({ x, y }))));
    }
    watchSpeed(delta);
  };

  const ray = new THREE.Raycaster();
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const cellUnder = (left: number, top: number, lift: number): Point | null => {
    ray.setFromCamera(new THREE.Vector2((left / width) * 2 - 1, 1 - (top / height) * 2), camera);
    floor.constant = -lift;
    const hit = ray.ray.intersectPlane(floor, new THREE.Vector3());
    if (!hit) return null;
    const at = toCell(hit, swap);
    const cell = { x: Math.round(at.x), y: Math.round(at.y) };
    return cell.x >= 0 && cell.y >= 0 && cell.x < COLS && cell.y < ROWS ? cell : null;
  };
  const cellAt = (left: number, top: number) => cellUnder(left, top, 0);
  // 背の高い砲台は、上のほうを押しても選べる
  const pick = (left: number, top: number, battle: Battle) => {
    const high = cellUnder(left, top, 0.45);
    return high && towerAt(battle, high.x, high.y) ? high : cellAt(left, top);
  };

  const dispose = () => {
    disposed = true;
    observer.disconnect();
    scene.traverse((item) => {
      if (!(item instanceof THREE.Mesh)) return;
      item.geometry.dispose();
      for (const material of [item.material].flat() as THREE.MeshStandardMaterial[]) {
        material.map?.dispose();
        material.dispose();
      }
      if (item instanceof THREE.InstancedMesh) item.dispose();
    });
    sun.shadow.map?.dispose();
    reflection.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    overlay.remove();
  };

  return { show, render, pick, cellAt, where, view, dispose };
}
