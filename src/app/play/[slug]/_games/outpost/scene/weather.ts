import * as THREE from "three";
import { Instances } from "@/app/play/[slug]/_games/outpost/scene/instances";
import { makeRandom, type Ground } from "@/app/play/[slug]/_games/outpost/scene/space";
import type { Mood } from "@/app/play/[slug]/_games/outpost/stages";

// 空を舞うもの。風の向きと速さ（マス/秒）・ゆれ・大きさ。glowing は自分で光るもの（火の粉・電気の粒）
type Weather = {
  color: string;
  count: number;
  size: number;
  wind: readonly [x: number, y: number, z: number];
  sway: number;
  opacity: number;
  glowing?: boolean;
};

const WEATHER: Record<Mood, Weather> = {
  dusk: { color: "#ffcf9a", count: 50, size: 0.07, wind: [0.5, 0.03, 0.1], sway: 0.25, opacity: 0.5 },
  noon: { color: "#fff4d8", count: 40, size: 0.06, wind: [0.35, 0.03, 0.05], sway: 0.25, opacity: 0.5 },
  iron: { color: "#d8c0b4", count: 50, size: 0.06, wind: [0.6, -0.05, 0.1], sway: 0.2, opacity: 0.45 },
  storm: { color: "#ffe2a6", count: 150, size: 0.13, wind: [4.2, -0.1, 0.7], sway: 0.3, opacity: 0.65 },
  night: { color: "#9db8ff", count: 40, size: 0.06, wind: [0.2, 0.05, 0], sway: 0.3, opacity: 0.45, glowing: true },
  snow: { color: "#ffffff", count: 90, size: 0.1, wind: [0.25, -0.6, 0.1], sway: 0.35, opacity: 0.85 },
  blizzard: { color: "#ffffff", count: 230, size: 0.15, wind: [3, -1.5, 0.6], sway: 0.35, opacity: 0.8 },
  aurora: { color: "#b6ffe6", count: 80, size: 0.09, wind: [0.15, -0.35, 0], sway: 0.35, opacity: 0.7, glowing: true },
  ash: { color: "#cbbfb4", count: 110, size: 0.09, wind: [0.5, -0.4, 0.1], sway: 0.4, opacity: 0.55 },
  forge: { color: "#ff9a4a", count: 80, size: 0.1, wind: [0.3, 0.7, 0], sway: 0.35, opacity: 0.9, glowing: true },
  magma: { color: "#ff7a2a", count: 110, size: 0.11, wind: [0.25, 0.9, 0], sway: 0.4, opacity: 0.95, glowing: true },
  steel: { color: "#cfe4ff", count: 40, size: 0.06, wind: [0.1, 0.25, 0], sway: 0.1, opacity: 0.5, glowing: true },
  volt: { color: "#8fc4ff", count: 80, size: 0.09, wind: [0, 0.8, 0], sway: 0.08, opacity: 0.8, glowing: true },
  core: { color: "#ff5a4a", count: 90, size: 0.1, wind: [0, 0.7, 0], sway: 0.1, opacity: 0.85, glowing: true },
};
const HEIGHT = 4;

const wrap = (value: number, size: number) => ((value % size) + size) % size;

// 天気。砂ぼこり・雪・灰・火の粉などを、盤の上に漂わせる
export function createWeather(scene: THREE.Scene, glow: THREE.Texture, mood: Mood, half: Ground) {
  const { color, count, size, wind, sway, opacity, glowing } = WEATHER[mood];
  const random = makeRandom(91);
  const flakes = new Instances(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: glow,
      color,
      transparent: true,
      opacity,
      blending: glowing ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
    count,
    { order: 4 },
  );
  scene.add(flakes.mesh);
  const [width, depth] = [(half.x + 2.5) * 2, (half.z + 2.5) * 2];
  const seeds = Array.from({ length: count }, () => ({
    x: random() * width,
    y: random() * HEIGHT,
    z: random() * depth,
    size: size * (0.6 + random() * 0.9),
    phase: random() * 6,
    speed: 0.75 + random() * 0.5,
  }));
  return {
    // light は重い端末用。数を減らす
    draw(time: number, camera: THREE.Camera, light: boolean) {
      flakes.clear();
      const shown = light ? count / 2 : count;
      for (let i = 0; i < shown; i++) {
        const { x, y, z, size: scale, phase, speed } = seeds[i];
        const at = time * speed;
        flakes.face(
          wrap(x + wind[0] * at + Math.sin(time * 1.3 + phase) * sway, width) - width / 2,
          wrap(y + wind[1] * at, HEIGHT),
          wrap(z + wind[2] * at + Math.cos(time * 1.1 + phase) * sway, depth) - depth / 2,
          scale,
          camera,
          "#ffffff",
        );
      }
    },
  };
}
