import * as THREE from "three";
import { ENEMIES, type EnemyKind } from "@/app/play/[slug]/_games/outpost/enemies";
import { makeEnemy } from "@/app/play/[slug]/_games/outpost/scene/enemyModels";
import { assemble } from "@/app/play/[slug]/_games/outpost/scene/kit";
import { canUse3D, createPaint, createReflection } from "@/app/play/[slug]/_games/outpost/scene/material";
import { makePad, makeTower } from "@/app/play/[slug]/_games/outpost/scene/towerModels";
import { MAX_LEVEL, TOWER_KINDS, type Branch, type TowerKind } from "@/app/play/[slug]/_games/outpost/towers";

// ボタンや説明に出す、砲台・敵の小さな絵。盤と同じ形を1回だけまとめて撮り、使いまわす
export const enemyIcon = (kind: EnemyKind) => `enemy/${kind}`;
export const towerIcon = (kind: TowerKind, level: number, branch: Branch | null) =>
  branch ? `${kind}/${branch}` : `${kind}/${level}`;

const SIZE = 144;
const icons = new Map<string, string>();
let started = false;
const listeners = new Set<() => void>();

// 1種類ずつ間を空けて撮り、画面の動きを止めない
function shoot() {
  if (!canUse3D()) return;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(SIZE, SIZE);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  const scene = new THREE.Scene();
  const reflection = createReflection(renderer);
  scene.environment = reflection.texture;
  scene.environmentIntensity = 0.5;
  scene.add(new THREE.HemisphereLight("#ffffff", "#c0a888", 3.4));
  const light = new THREE.DirectionalLight("#ffe2bd", 3);
  light.position.set(-3, 5, 4);
  // 黒い機体でも輪郭が見えるよう、後ろからも照らす
  const back = new THREE.DirectionalLight("#bcd4ff", 5);
  back.position.set(3, 4, -4);
  scene.add(light, back);
  const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 40);
  const paint = createPaint();
  const shot = (key: string, geometry: THREE.BufferGeometry, turn: number) => {
    geometry.computeBoundingSphere();
    const { center, radius } = geometry.boundingSphere ?? new THREE.Sphere(new THREE.Vector3(), 1);
    const mesh = new THREE.Mesh(geometry, paint);
    mesh.position.copy(center).negate();
    const holder = new THREE.Group();
    holder.rotation.y = turn;
    holder.add(mesh);
    scene.add(holder);
    camera.position.set(0, 0.55, 1).multiplyScalar((radius * 0.84) / Math.sin(Math.PI / 18));
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    icons.set(key, renderer.domElement.toDataURL());
    scene.remove(holder);
    geometry.dispose();
  };
  const jobs = [
    ...TOWER_KINDS.map((kind) => () => {
      for (let level = 1; level <= MAX_LEVEL; level++) {
        shot(towerIcon(kind, level, null), assemble(makePad(level), makeTower(kind, level, null)), 0.7);
      }
      for (const branch of ["a", "b"] as const) {
        shot(towerIcon(kind, MAX_LEVEL, branch), assemble(makePad(4), makeTower(kind, MAX_LEVEL, branch)), 0.7);
      }
    }),
    ...(Object.keys(ENEMIES) as EnemyKind[]).map((kind) => () => shot(enemyIcon(kind), makeEnemy(kind), 0.6)),
  ];
  const next = () => {
    const job = jobs.shift();
    if (job) {
      job();
      listeners.forEach((notify) => notify());
      setTimeout(next, 24);
      return;
    }
    paint.dispose();
    reflection.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
  next();
}

export function subscribeIcons(listener: () => void) {
  listeners.add(listener);
  if (!started) {
    started = true;
    // 画面を先に出してから撮る
    setTimeout(shoot, 30);
  }
  return () => {
    listeners.delete(listener);
  };
}
export const readIcon = (key: string) => icons.get(key) ?? null;
