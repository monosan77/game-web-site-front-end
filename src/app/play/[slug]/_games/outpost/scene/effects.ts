import * as THREE from "three";
import { Instances } from "@/app/play/[slug]/_games/outpost/scene/instances";

type Particle = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  size: number;
  color: string;
  age: number;
  life: number;
};
type Wave = { x: number; y: number; z: number; radius: number; color: string; age: number; life: number };
type Flash = { x: number; y: number; z: number; size: number; color: string; age: number; life: number };
export type BeamStyle = "arc" | "ray" | "molten" | "rail" | "strike";
type Beam = { from: THREE.Vector3; to: THREE.Vector3; style: BeamStyle; seed: number; age: number; life: number };

const BEAMS: Record<BeamStyle, { color: string; width: number }> = {
  arc: { color: "#ffb84a", width: 0.05 },
  ray: { color: "#ffe08a", width: 0.09 },
  molten: { color: "#ff5a1e", width: 0.1 },
  rail: { color: "#8fb8ff", width: 0.1 },
  strike: { color: "#ffb45e", width: 0.55 },
};
const MAX_PARTICLES = 420;
const jitter = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
};
const a = new THREE.Vector3();
const b = new THREE.Vector3();

// 火花・衝撃波・閃光・電撃。ルールには関係しない、見た目だけのもの
export function createEffects(scene: THREE.Scene, glow: THREE.Texture) {
  const additive = (options: THREE.MeshBasicMaterialParameters = {}) =>
    new THREE.MeshBasicMaterial({
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
      ...options,
    });
  const tinted = { tinted: true, order: 5 };
  const sparks = new Instances(
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshBasicMaterial({ toneMapped: false }),
    MAX_PARTICLES,
    { tinted: true },
  );
  const rings = new Instances(
    new THREE.RingGeometry(0.91, 1, 64).rotateX(-Math.PI / 2),
    additive({ side: THREE.DoubleSide }),
    60,
    tinted,
  );
  // 盤をまたぐ大きな輪は、太くなりすぎないように細い形で出す
  const wideRings = new Instances(
    new THREE.RingGeometry(0.975, 1, 96).rotateX(-Math.PI / 2),
    additive({ side: THREE.DoubleSide }),
    20,
    tinted,
  );
  const halos = new Instances(new THREE.PlaneGeometry(1, 1), additive({ map: glow }), 420, tinted);
  const bolts = new Instances(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), additive(), 420, tinted);
  scene.add(sparks.mesh, rings.mesh, wideRings.mesh, halos.mesh, bolts.mesh);

  let particles: Particle[] = [];
  let waves: Wave[] = [];
  let flashes: Flash[] = [];
  let beams: Beam[] = [];

  const particle = (options: Partial<Particle> & { x: number; y: number; z: number; color: string }) => {
    if (particles.length >= MAX_PARTICLES) return;
    particles.push({ vx: 0, vy: 0, vz: 0, gravity: 0, size: 0.05, age: 0, life: 0.4, ...options });
  };

  return {
    halos,
    particle,
    // 四方に飛び散らせる
    burst(x: number, y: number, z: number, color: string, count: number, speed = 1.6, size = 0.05) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const out = speed * (0.25 + Math.random() * 0.75);
        particle({
          x,
          y,
          z,
          vx: Math.cos(angle) * out,
          vy: 0.6 + Math.random() * speed,
          vz: Math.sin(angle) * out,
          gravity: 4.5,
          life: 0.35 + Math.random() * 0.4,
          size: size * (0.6 + Math.random() * 0.8),
          color,
        });
      }
    },
    // ゆっくり立ちのぼる煙
    smoke(x: number, y: number, z: number, color: string, count: number, spread: number, size = 0.13) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const out = Math.random() * spread;
        particle({
          x: x + Math.cos(angle) * out * 0.4,
          y,
          z: z + Math.sin(angle) * out * 0.4,
          vx: Math.cos(angle) * out,
          vy: 0.5 + Math.random() * 0.7,
          vz: Math.sin(angle) * out,
          life: 0.5 + Math.random() * 0.5,
          size: size * (0.6 + Math.random() * 0.7),
          color,
        });
      }
    },
    wave: (x: number, y: number, z: number, radius: number, color: string, life = 0.4) =>
      waves.push({ x, y, z, radius, color, life, age: 0 }),
    flash: (x: number, y: number, z: number, size: number, color: string, life = 0.12) =>
      flashes.push({ x, y, z, size, color, life, age: 0 }),
    beam: (from: THREE.Vector3, to: THREE.Vector3, style: BeamStyle, life: number) =>
      beams.push({ from, to, style, life, age: 0, seed: Math.random() * 100 }),

    update(dt: number) {
      for (const p of particles) {
        p.age += dt;
        p.vy -= p.gravity * dt;
        p.x += p.vx * dt;
        p.y = Math.max(0.03, p.y + p.vy * dt);
        p.z += p.vz * dt;
      }
      for (const list of [waves, flashes, beams]) for (const item of list) item.age += dt;
      const alive = <T extends { age: number; life: number }>(list: T[]) => list.filter(({ age, life }) => age < life);
      particles = alive(particles);
      waves = alive(waves);
      flashes = alive(flashes);
      beams = alive(beams);
    },

    // にじむ光は、呼ぶ側が halos に足したあとに描く
    draw(camera: THREE.Camera) {
      for (const layer of [sparks, rings, wideRings, bolts]) layer.clear();
      for (const p of particles) {
        sparks.add({ x: p.x, y: p.y, z: p.z, scale: p.size * (1 - (p.age / p.life) ** 2) }, p.color);
      }
      for (const w of waves) {
        const t = w.age / w.life;
        const layer = w.radius > 4.5 ? wideRings : rings;
        layer.add({ x: w.x, y: w.y, z: w.z, scale: w.radius * (0.25 + 0.75 * (1 - (1 - t) ** 2)) }, w.color, 1 - t);
      }
      for (const f of flashes) {
        const t = f.age / f.life;
        halos.face(f.x, f.y, f.z, f.size * (0.7 + 0.5 * t), camera, f.color, 1 - t);
      }
      for (const { from, to, style, seed, age, life } of beams) {
        const fade = 1 - age / life;
        const { color, width } = BEAMS[style];
        const steps = style === "arc" || style === "molten" ? 6 : 1;
        const shape = seed + Math.floor(age * 40) * 7;
        const reach = from.distanceTo(to) * (style === "arc" ? 0.09 : 0.03);
        a.copy(from);
        for (let i = 1; i <= steps; i++) {
          b.copy(from).lerp(to, i / steps);
          if (i < steps) {
            b.x += jitter(shape + i) * reach;
            b.y += jitter(shape + i + 31) * reach;
            b.z += jitter(shape + i + 67) * reach;
          }
          bolts.span(a, b, width * fade, color, 0.55);
          bolts.span(a, b, width * 0.35 * fade, "#ffffff", 1);
          a.copy(b);
        }
        halos.face(to.x, to.y, to.z, 0.9 * fade + 0.2, camera, color, fade);
      }
    },
  };
}
