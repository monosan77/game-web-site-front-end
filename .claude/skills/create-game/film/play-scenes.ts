// 対戦の記録（plays.json）を、そのとおりの時刻に操作して再生する場面。結果は、ゲームのルールで本当に試したもの。
// 1-3・1-5 の記録は「ふつう」・永久強化なし。攻略・検証・比較の動画で使う
import chapter from "./chapter1.json";
import plays from "./plays.json";
import type { Scene, Shot } from "./outpost-scenes";
import {
  build,
  callWave,
  canCallWave,
  createBattle,
  fireSkill,
  step,
  towerAt,
  upgrade,
  type Battle,
} from "@/app/play/[slug]/_games/outpost/logic";
import { STAGES } from "@/app/play/[slug]/_games/outpost/stages";
import { TOWERS, type Branch, type TowerKind } from "@/app/play/[slug]/_games/outpost/towers";

type Play = keyof typeof plays;
type Entry = [number, string, number, number, string?];
const queues = new WeakMap<Battle, Entry[]>();

// 記録どおりに操作する。ゲームの時間を 1/60 秒進めるたびに呼ぶ
function follow(battle: Battle, note?: (sound: "build" | "upgrade" | "evolve") => void, most = Infinity) {
  const queue = queues.get(battle);
  for (let n = 0; n < most && queue && queue.length > 0 && queue[0][0] <= battle.time + 0.002; n++) {
    const [, what, x, y, kind] = queue.shift() as Entry;
    const done =
      what === "build"
        ? build(battle, kind as TowerKind, x, y)
        : what === "up"
          ? upgrade(battle, towerAt(battle, x, y)!, (kind as Branch) ?? null)
          : fireSkill(battle, "strike", { x, y });
    if (!done) throw new Error(`記録どおりに操作できない: ${battle.time} ${what} ${x},${y}`);
    if (what !== "strike") note?.(what === "build" ? "build" : kind ? "evolve" : "upgrade");
  }
}

type Options = Partial<Pick<Scene, "camera" | "select" | "marks" | "acts" | "tags">> & {
  from: number;
  length: number;
  speed?: number | ((t: number) => number);
  swap?: boolean;
  size?: [number, number];
  insets?: Scene["insets"];
};
const replay = (name: string, play: Play, { from, length, speed = 1, ...rest }: Options): Scene => ({
  name,
  length,
  battle: () => {
    const { stage, acts } = plays[play];
    const battle = createBattle(STAGES.find(({ id }) => id === stage)!, "normal", {} as never);
    queues.set(battle, [...acts] as Entry[]);
    // from が負のときは、はじめの砲台も置かずに止めておく（acts で1基ずつ置き、波を呼ぶ）
    if (from < 0) return battle;
    follow(battle);
    callWave(battle);
    while (battle.time < from && !battle.result) {
      step(battle, 1 / 60);
      follow(battle);
    }
    battle.events = [];
    return battle;
  },
  tick: (battle, note) => follow(battle, note),
  speed: typeof speed === "number" ? () => speed : speed,
  ...rest,
});

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};
// 中心 look のまわりを、角度 turn・高さ up・距離 far で見る
const around = (look: [number, number, number], turn: number, up: number, far: number, fov = 40): Shot => ({
  at: [look[0] + Math.sin(turn) * far, look[1] + up, look[2] + Math.cos(turn) * far],
  look,
  fov,
});

// --- 検証: 機関砲だけでクリアできる？ 上から見た、ゲームそのままの画面
const TALL = { insets: { left: 6, right: 6, top: 205, bottom: 220 } };
const GUN_ONLY: Scene[] = [
  replay("g0", "gunA", { ...TALL, from: 284.6, length: 2.2, speed: 1.6 }),
  replay("g1", "gunA", { ...TALL, from: 0, length: 3.4, speed: 9 }),
  replay("g2", "gunA", { ...TALL, from: 176, length: 2.6, speed: 9 }),
  replay("g3", "gunA", { ...TALL, from: 282.5, length: 7.4, speed: 2.1 }),
  replay("g4", "gunB", { ...TALL, from: 176, length: 3.4, speed: 9 }),
  replay("g5", "gunB", { ...TALL, from: 284, length: 4, speed: 2.4 }),
  replay("g6", "gunB", { ...TALL, from: 424, length: 8.6, speed: 2.2 }),
];

// --- 比較: 同じ砲台・同じ資材で、置く場所だけを変える。上下に分けて同時に進める
const HALF = {
  size: [540, 306] as [number, number],
  swap: true,
  camera: (): Shot => ({ at: [0, 11.6, 5.4], look: [0, 0, 0.15], fov: 40 }),
};
const PLACE: Scene[] = [
  // はじめは、上の基地が崩れる直前を見せて、指を止める
  [125.5, 2.8, 1.7],
  [60, 3.8, 5],
  [121, 6.4, 2.6],
].flatMap(([from, length, speed], i) =>
  (["gate", "good"] as const).map((play) => replay(`p${i}${play}`, play, { ...HALF, from, length, speed })),
);
PLACE.push(
  ...(["gate", "good"] as const).map((play) =>
    replay(`p3${play}`, play, {
      ...HALF,
      from: 20,
      length: 5.4,
      speed: 1,
      select: () => (play === "gate" ? { x: 6, y: 0 } : { x: 3, y: 4 }),
    }),
  ),
  replay("p4", "good", { ...TALL, from: 397, length: 5.6, speed: 3 }),
);

// --- クイズ: 重戦車8両の列に、資材700で買えるだけ並べる（1-4 の第5波と同じ硬さ）
const tanks = (kind: TowerKind | null, seconds: number) => () => {
  const battle = createBattle(STAGES.find(({ id }) => id === "1-4")!, "normal", {} as never);
  const { paths } = battle.stage;
  const reach = (x: number, y: number) => {
    let seen = 0;
    for (const path of paths) {
      for (let i = 1; i < path.length; i++) {
        const [[a, b], [c, d]] = [path[i - 1], path[i]];
        const length = Math.hypot(c - a, d - b);
        for (let k = 0; k < length * 4; k++) {
          const t = k / (length * 4);
          if (Math.hypot(a + (c - a) * t - x, b + (d - b) * t - y) <= 2.4) seen++;
        }
      }
    }
    return seen;
  };
  battle.gold = 700;
  if (kind) {
    const cells = Array.from({ length: 99 }, (_, i) => ({ x: i % 9, y: Math.floor(i / 9) }))
      .filter(({ x, y }) => !battle.blocked.has(`${x},${y}`))
      .map((cell) => ({ ...cell, seen: reach(cell.x, cell.y) }))
      .sort((a, b) => b.seen - a.seen);
    for (const { x, y } of cells) if (!build(battle, kind, x, y)) break;
  }
  battle.lives = battle.maxLives = 999;
  battle.wave = 4;
  callWave(battle);
  battle.spawns = Array.from({ length: 8 }, (_, i) => ({ at: battle.time + i * 1.1, kind: "tank" as const, path: 0 }));
  for (let t = 0; t < seconds; t += 1 / 60) {
    step(battle, 1 / 60);
    battle.nextIn = null;
  }
  battle.events = [];
  return battle;
};
const quiz = (name: string, kind: TowerKind | null, from: number, length: number, speed: number, rest: Partial<Scene>): Scene => ({
  name,
  length,
  battle: tanks(kind, from),
  // ほかの波が来ないようにする
  tick: (battle) => {
    battle.nextIn = null;
  },
  speed: () => speed,
  ...rest,
});
const leader = (battle: Battle) => battle.enemies[0] ?? { x: 4, y: 5, dir: { x: 0, y: 1 } };
const QUIZ: Scene[] = [
  quiz("q0", null, 11, 2.6, 1, {
    camera: (t, battle) => {
      const { x, y, dir } = leader(battle);
      const [ax, az] = [x - 4, y - 5];
      return { at: [ax + dir.x * 2.6 + 0.9 - t * 0.2, 1.25, az + dir.y * 2.6 + 0.7], look: [ax - dir.x * 0.8, 0.45, az - dir.y * 0.8], fov: 46 };
    },
  }),
  quiz("q1", null, 13, 5.2, 1, { camera: (t) => around([0, 0, -0.5], -0.5 + t * 0.09, 7.5, 7, 40) }),
  ...(["gun", "howitzer", "coil"] as const).map((kind, i) =>
    quiz(`q${i + 2}`, kind, 6, 6.4, 5.8, { camera: (t) => around([0, 0, -0.1], 0.35 - t * 0.1, 9.4, 7.4, 47) }),
  ),
  quiz("q5", "coil", 15, 3.6, 0.8, {
    camera: (t, battle) => {
      const { x, y } = leader(battle);
      return around([x - 4, 0.5, y - 5], 0.7 + t * 0.12, 1.9, 3.2, 44);
    },
  }),
];

// --- 100体: 曲も字幕も切りかえもない、1カットの映像。曲がり角のそばに、進化した砲台を並べておく
const SWARM: Scene = {
  name: "swarm",
  length: 21,
  battle: () => {
    const battle = createBattle(STAGES.find(({ id }) => id === "2-3")!, "normal", {} as never);
    battle.lives = battle.maxLives = 999;
    const places: [number, number, TowerKind][] = [
      [5, 6, "gun"],
      [5, 7, "howitzer"],
      [4, 7, "cooler"],
      [4, 6, "coil"],
      [5, 4, "launcher"],
      [6, 9, "flamer"],
      [5, 9, "gun"],
      [5, 3, "howitzer"],
      [4, 4, "cooler"],
      [7, 6, "coil"],
    ];
    for (const [x, y, kind] of places) {
      battle.gold = 99999;
      const tower = build(battle, kind, x, y)!;
      upgrade(battle, tower);
      upgrade(battle, tower);
      upgrade(battle, tower, "a");
    }
    battle.wave = 5;
    callWave(battle);
    // 呼べるようになったらすぐ次の波を呼び、敵が50体あまりになったところから映す
    while (battle.time < 49.5) {
      step(battle, 1 / 60);
      if (canCallWave(battle)) callWave(battle);
    }
    battle.events = [];
    return battle;
  },
  tick: (battle) => {
    if (canCallWave(battle)) callWave(battle);
  },
  count: (_, kills) => Math.min(100, kills),
  speed: () => 0.8,
  camera: (t) => {
    const k = ease(t / 21);
    return around([mix(1.9, 1.5, k), 0.1, mix(-0.9, 0.2, k)], mix(1.05, 0.3, k), mix(4.4, 6.4, k), mix(4.6, 5.6, k), mix(46, 48, k));
  },
};

// --- 攻略（横向き）: 1-5 六脚要塞。右に説明を出すので、盤は左に寄せる
const WIDE = { size: [960, 540] as [number, number], swap: true, insets: { left: 8, right: 306, top: 44, bottom: 62 } };
const GUIDE: Scene[] = [
  replay("u0", "fortress", {
    size: [960, 540],
    swap: true,
    from: 471,
    length: 5.5,
    speed: 1,
    camera: (t, battle) => {
      const boss = battle.enemies.find(({ kind }) => kind === "fortress") ?? battle.enemies[0];
      const [x, z] = [boss.y - 5, boss.x - 4];
      return around([x - 0.9, 1, z], 0.9 - t * 0.12, 1.3, 5, 40);
    },
  }),
  replay("u1", "fortress", { ...WIDE, from: 455, length: 6, speed: 0.5 }),
  replay("u2", "fortress", {
    ...WIDE,
    from: -1,
    length: 13,
    speed: (t) => (t < 9.5 ? 0 : 1.6),
    acts: [
      ...[1, 3.6, 6.2].map((t) => ({ t, run: (battle: Battle) => follow(battle, undefined, 1), sound: "build" as const })),
      { t: 9.4, run: (battle) => void callWave(battle) },
    ],
    marks: [
      [3, 8, "①"],
      [3, 2, "②"],
      [5, 5, "③"],
    ],
  }),
  replay("u3", "fortress", { ...WIDE, from: 18, length: 9.5, speed: 4.4, marks: [[5, 6, "④"], [3, 3, "⑤"]] }),
  replay("u4", "fortress", { ...WIDE, from: 70, length: 10.5, speed: 5.2, marks: [[2, 2, "⑥"], [2, 3, "⑦"]] }),
  replay("u5", "fortress", { ...WIDE, from: 153, length: 10.5, speed: 5.2, marks: [[3, 8, "進化"], [3, 2, "進化"]] }),
  replay("u6", "fortress", { ...WIDE, from: 222, length: 10.5, speed: 7.4, marks: [[5, 5, "進化"], [5, 6, "進化"]] }),
  replay("u7", "fortress", { ...WIDE, from: 342, length: 9.5, speed: 9, marks: [[2, 2, "進化"], [2, 3, "進化"]] }),
  replay("u8", "fortress", { ...WIDE, from: 459, length: 15, speed: (t) => (t < 9 ? 4.6 : 1.6) }),
  replay("u9", "fortress", {
    ...WIDE,
    from: 440,
    length: 9,
    speed: 0.5,
    marks: [
      [3, 8, "①"],
      [3, 2, "②"],
      [5, 5, "③"],
      [5, 6, "④"],
      [3, 3, "⑤"],
      [2, 2, "⑥"],
      [2, 3, "⑦"],
      [6, 5, "⑧"],
      [6, 6, "⑨"],
      [2, 8, "⑩"],
      [4, 8, "⑪"],
    ],
  }),
];

// --- 1章の解説実況（横向き）。台本（chapter1-script.mjs）と声の長さから作った時刻の表（chapter1.json）のとおりに進める
type Talk = {
  name: string;
  play: string;
  from: number;
  length: number;
  close?: string;
  start: number | null;
  runs: { until: number; rate: number }[];
  places: { t: number; count: number }[];
};
// 敵を近くで追うカメラ。倒したあとは、倒した場所を映し続ける
const chase = (kind: string, sight: { x: number; z: number }) => (t: number, battle: Battle) => {
  const target = battle.enemies.find((enemy) => enemy.kind === kind);
  const large = kind === "fortress";
  if (target) [sight.x, sight.z] = [target.y - 5, target.x - 4];
  const look: [number, number, number] = [sight.x - 0.3, large ? 0.9 : kind === "gunship" ? 1.1 : 0.3, sight.z];
  return around(look, 0.85 - t * 0.09, large ? 1.7 : 2.1, large ? 5 : 4.2, 42);
};
const talk = ({ name, play, from, length, close, start, runs, places }: Talk): Scene => {
  // 置いた・進化した砲台の名前を、しばらく出す
  const seen = new Map<string, { label: string; t: number }>();
  const known = new Map<number, string>();
  return replay(name, play as Play, {
    swap: true,
    size: close ? [960, 540] : [664, 456],
    insets: { left: 4, right: 40, top: 14, bottom: 6 },
    from,
    length,
    speed: (t) => (runs.find(({ until }) => t < until - 1e-6) ?? runs[runs.length - 1]).rate,
    camera: close ? chase(close, { x: 0, z: 0 }) : undefined,
    acts: [
      ...places.map(({ t, count }) => ({ t, run: (battle: Battle) => follow(battle, undefined, count), sound: "build" as const })),
      ...(start === null ? [] : [{ t: start, run: (battle: Battle) => void callWave(battle) }]),
    ],
    tags: (battle, t) => {
      if (close) return [];
      for (const { id, x, y, kind, branch } of battle.towers) {
        const label = branch ? TOWERS[kind].evolutions[branch].name : TOWERS[kind].name;
        if (known.get(id) === label) continue;
        known.set(id, label);
        // 途中から映す場面の、はじめからある砲台には付けない
        if (t > 0.05) seen.set(`${x},${y}`, { label, t });
      }
      return [...seen].filter(([, tag]) => t - tag.t < 2.6).map(([at, { label }]) => [...at.split(",").map(Number), label] as [number, number, string]);
    },
  });
};

export const PLAY_SCENES: Scene[] = [
  ...(chapter.films as unknown as { scenes: Talk[] }[]).flatMap(({ scenes }) => scenes.map(talk)),
  ...GUN_ONLY, ...PLACE, ...QUIZ, SWARM, ...GUIDE];
