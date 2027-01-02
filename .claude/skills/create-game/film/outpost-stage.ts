// 1コマずつ描いて取り出すページ。render-film.mjs が、ヘッドレスのブラウザで開いて呼ぶ
import { step, type BattleEvent } from "@/app/play/[slug]/_games/outpost/logic";
import { createBattleScene } from "@/app/play/[slug]/_games/outpost/scene/battleScene";
import { SCENES } from "./outpost-scenes";

const FPS = 30;
type Camera = {
  position: { set: (x: number, y: number, z: number) => void; x: number; y: number; z: number };
  lookAt: (x: number, y: number, z: number) => void;
  clearViewOffset: () => void;
  updateProjectionMatrix: () => void;
  fov: number;
  near: number;
};
type Fog = { near: number; far: number };
declare global {
  interface Window {
    // battleScene.ts に、撮影のときだけ差し込む（render-film.mjs の差し替え）。カメラを置きかえる
    __film?: (camera: Camera, fog: Fog, shake: number) => void;
    film: unknown;
  }
}

// 乱数を固定し、撮り直しても同じ動画になるようにする
function seed(value: number) {
  let s = value;
  Math.random = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

localStorage.setItem("outpost-defense:quality", "high");

window.film = {
  list: SCENES.map(({ name, length }) => ({ name, frames: Math.round(length * FPS) })),
  open(index: number) {
    const scene = SCENES[index];
    seed(index + 11);
    const battle = scene.battle();
    const host = document.getElementById("host") as HTMLElement;
    host.replaceChildren();
    const edge = { left: 0, top: 0, right: 0, bottom: 0 };
    const stage = createBattleScene(host, {
      stage: battle.stage,
      swap: false,
      insets: edge,
      focus: { x: 4, y: 5 },
      onLayout: () => {},
      onLost: () => {
        throw new Error("描く場所を失った");
      },
    });
    if (!stage) throw new Error("3D を描けない");
    let t = 0;
    window.__film = (camera, fog, shake) => {
      const { at, look, fov } = scene.camera(t, battle);
      const jolt = () => (Math.random() * 2 - 1) * shake * 0.6;
      camera.clearViewOffset();
      camera.near = 0.3;
      camera.fov = fov;
      camera.updateProjectionMatrix();
      camera.position.set(at[0] + jolt(), at[1] + jolt(), at[2] + jolt());
      camera.lookAt(...look);
      const far = Math.hypot(at[0] - look[0], at[1] - look[1], at[2] - look[2]);
      fog.near = far + 5;
      fog.far = far + 24;
    };
    const out = document.createElement("canvas");
    const [gl, overlay] = host.querySelectorAll("canvas");
    out.width = gl.width;
    out.height = gl.height;
    const ctx = out.getContext("2d") as CanvasRenderingContext2D;
    const acts = [...(scene.acts ?? [])].sort((a, b) => a.t - b.t);
    const log: { t: number; event: BattleEvent | { type: "act"; sound: string } }[] = [];
    // 動きはじめの途中から映すため、先に少しだけ描いておく
    stage.render({ battle, selected: null, choice: null, delta: 0, moved: 0 });
    (window.film as Record<string, unknown>).next = (shoot: boolean) => {
      while (acts.length > 0 && acts[0].t <= t + 1e-6) {
        const { run, sound } = acts.shift()!;
        run(battle);
        if (sound) log.push({ t, event: { type: "act", sound } });
      }
      const moved = (scene.speed?.(t, battle) ?? 1) / FPS;
      step(battle, moved);
      for (const event of battle.events) {
        log.push({ t, event });
        stage.show(event);
      }
      battle.events = [];
      stage.render({ battle, selected: null, choice: null, delta: 1 / FPS, moved });
      t += 1 / FPS;
      if (!shoot) return null;
      ctx.drawImage(gl, 0, 0);
      ctx.drawImage(overlay, 0, 0, out.width, out.height);
      return out.toDataURL("image/jpeg", 0.95);
    };
    Object.assign(window.film as object, {
      log,
      look: () => battle.enemies.map((e) => [e.kind, +e.x.toFixed(1), +e.y.toFixed(1), Math.round(e.hp), e.maxHp]),
    });
  },
};
