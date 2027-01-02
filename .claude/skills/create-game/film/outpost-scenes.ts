// 第七採掘基地の紹介動画の場面。ゲームの盤面（logic.ts）と3D（battleScene.ts）をそのまま使い、
// カメラと、砲台を置く・進化させる・必殺技を撃つ時刻だけを、ここで決める。時刻は場面のはじめからの秒。
// 場面の長さは、ボスの曲（138BPM）の拍でそろえる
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
import type { SkillKey } from "@/app/play/[slug]/_games/outpost/skills";
import { STAGES } from "@/app/play/[slug]/_games/outpost/stages";
import type { Branch, TowerKind } from "@/app/play/[slug]/_games/outpost/towers";

export const BEAT = 60 / 138;
const BAR = BEAT * 4;

type V3 = [number, number, number];
// カメラ。at から look を見る。盤のまんなかが (0, 0, 0)、1マスが 1、x は右・y は上・z は手前
export type Shot = { at: V3; look: V3; fov: number };
// sound は、ゲームでは画面の操作で鳴る音（置いた・強くした・進化させた）
type Act = { t: number; run: (battle: Battle) => void; sound?: "build" | "upgrade" | "evolve" };
export type Scene = {
  name: string;
  length: number;
  battle: () => Battle;
  // ないときは、ゲームと同じく、盤全体を斜め上から見る
  camera?: (t: number, battle: Battle) => Shot;
  acts?: Act[];
  // ゲームの進む速さ（見せ場でゆっくりにする）
  speed?: (t: number, battle: Battle) => number;
  // ゲームの時間が 1/60 秒進むたびに呼ぶ（記録どおりに操作するなど）
  tick?: (battle: Battle, note: (sound: NonNullable<Act["sound"]>) => void) => void;
  // 画面の大きさ（既定 540×960）・横長の盤・ゲームと同じ見え方のときに空けておくふち
  size?: [number, number];
  swap?: boolean;
  insets?: { left: number; top: number; right: number; bottom: number };
  // 射程の輪を出すマス・名札を付けるマス
  select?: (t: number) => { x: number; y: number } | null;
  marks?: [x: number, y: number, label: string][];
  // 場面の進み具合で変わる名札（置いた・進化した砲台の名前など）
  tags?: (battle: Battle, t: number) => [x: number, y: number, label: string][];
  // 画面に出す、倒した数
  count?: (battle: Battle, kills: number) => number;
};

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};
const out = (k: number) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;
export const between = (a: Shot, b: Shot, k: number): Shot => ({
  at: a.at.map((v, i) => mix(v, b.at[i], k)) as V3,
  look: a.look.map((v, i) => mix(v, b.look[i], k)) as V3,
  fov: mix(a.fov, b.fov, k),
});

type Plan = [x: number, y: number, kind: TowerKind, level: number, branch?: Branch];
const put = (battle: Battle, plans: Plan[]) => {
  for (const [x, y, kind, level, branch] of plans) {
    battle.gold = 99999;
    const tower = build(battle, kind, x, y);
    if (!tower) throw new Error(`${battle.stage.id} の ${x},${y} に ${kind} を置けない`);
    for (let i = 1; i < level; i++) upgrade(battle, tower);
    if (branch) upgrade(battle, tower, branch);
  }
};
// wave 番目の波から始め、seconds 秒だけ先に進めておく。rush なら、呼べるようになりしだい次の波も呼ぶ
const ready = (id: string, wave: number, plans: Plan[], seconds: number, { rush = false, late = [] as Plan[] } = {}) => {
  const stage = STAGES.find((s) => s.id === id)!;
  const battle = createBattle(stage, "normal", {} as never);
  put(battle, plans);
  battle.wave = wave - 1;
  battle.lives = battle.maxLives = 99;
  callWave(battle);
  for (let t = 0; t < seconds; t += 1 / 60) {
    step(battle, 1 / 60);
    if (rush && canCallWave(battle)) callWave(battle);
  }
  put(battle, late);
  battle.events = [];
  battle.shots = battle.shots.filter(() => false);
  return battle;
};
const skill = (t: number, key: SkillKey): Act => ({
  t,
  run: (battle) => {
    battle.skills[key] = 0;
    fireSkill(battle, key);
  },
});
const grow = (t: number, x: number, y: number, branch?: Branch): Act => ({
  t,
  sound: branch ? "evolve" : "upgrade",
  run: (battle) => {
    battle.gold = 99999;
    upgrade(battle, towerAt(battle, x, y)!, branch ?? null);
  },
});
const place = (t: number, plan: Plan): Act => ({ t, sound: "build", run: (battle) => put(battle, [plan]) });

const strike = (t: number, x: number, y: number): Act => ({
  t,
  run: (battle) => {
    battle.skills.strike = 0;
    fireSkill(battle, "strike", { x, y });
  },
});
// 置いて、育てる砲台の列と、大きく映す1つ
const LINE: [x: number, y: number, kind: TowerKind][] = [
  [3, 4, "gun"],
  [5, 3, "gun"],
  [2, 3, "howitzer"],
  [4, 3, "howitzer"],
  [2, 4, "gun"],
  [3, 3, "howitzer"],
  [4, 4, "gun"],
  [5, 4, "howitzer"],
  [1, 1, "gun"],
  [3, 1, "howitzer"],
];
const KILL = BEAT * 11;
let bossX = 0;
const bossOf = (battle: Battle) => battle.enemies.find(({ kind }) => kind === "crucible")!;
const HERO = [3, 4] as const;

export const SCENES: Scene[] = [
  {
    // つかみ: 道いっぱいの大群が、カメラへ向かって押し寄せる。上から見ると、列はどこまでも続いている
    name: "horde",
    length: BAR * 2,
    battle: () =>
      ready("1-1", 12, [], 14.2, {
        late: [
          [5, 4, "gun", 3, "a"],
          [6, 4, "howitzer", 3, "a"],
          [5, 6, "howitzer", 3, "b"],
          [6, 6, "gun", 3, "a"],
          [3, 4, "howitzer", 3, "a"],
          [3, 6, "gun", 3, "a"],
          [6, 7, "gun", 3, "b"],
        ],
      }),
    camera: (t) =>
      between(
        { at: [4.9 - t * 0.5, 2.5, 1.3], look: [-0.6, 0.1, -0.35], fov: 50 },
        { at: [1.8, 7, 6.2], look: [-1.3, 0, -1.3], fov: 42 },
        ease((t - BAR * 0.95) / (BAR * 0.6)),
      ),
  },
  {
    // 砲台を、拍に合わせて次々に置く
    name: "build",
    length: BAR * 1.5,
    battle: () => ready("1-1", 9, [], 7.5),
    acts: LINE.map(([x, y, kind], i) => place((i * BEAT) / 2 + 0.03, [x, y, kind, 1])),
    camera: (t) =>
      between({ at: [-3, 5.6, 4.6], look: [-0.6, 0, -1.9], fov: 46 }, { at: [0.4, 4.4, 3.4], look: [-0.6, 0.1, -1.8], fov: 46 }, t / (BAR * 1.5)),
  },
  {
    // 1つの砲台に寄り、強くして進化させる。つづけて、まわりの砲台も一気に育つ
    name: "evolve",
    length: BAR * 2.5,
    battle: () => ready("1-1", 12, LINE.map(([x, y, kind]) => [x, y, kind, 1] as Plan), 9),
    acts: [
      grow(BEAT, ...HERO),
      grow(BEAT * 2, ...HERO),
      grow(BEAT * 4, ...HERO, "a"),
      ...LINE.filter(([x, y]) => x !== HERO[0] || y !== HERO[1]).map(([x, y], i): Act => ({
        t: BEAT * 6 + (i * BEAT) / 4,
        sound: "upgrade",
        run: (battle) => [null, null, "a" as const].forEach((branch) => grow(0, x, y, branch ?? undefined).run(battle)),
      })),
    ],
    camera: (t) => {
      const [x, z] = [HERO[0] - 4, HERO[1] - 5];
      const turn = mix(-0.55, 0.35, out(t / (BAR * 1.6)));
      const close: Shot = { at: [x + Math.sin(turn) * 3, 2.1, z + Math.cos(turn) * 3], look: [x, 0.5, z], fov: 40 };
      return between(close, { at: [0.9, 4.6, 3.6], look: [-0.6, 0.1, -1.9], fov: 46 }, ease((t - BEAT * 5) / (BEAT * 1.6)));
    },
  },
  {
    // 軌道砲撃
    name: "strike",
    length: BAR * 1.5,
    battle: () =>
      ready("2-1", 13, [], 11, {
        late: [
          [5, 2, "launcher", 3, "a"],
          [4, 2, "gun", 3, "a"],
          [5, 3, "coil", 3, "a"],
          [3, 2, "cooler", 3, "a"],
          [1, 5, "gun", 3, "a"],
          [4, 6, "gun", 3, "a"],
          [3, 5, "launcher", 3, "a"],
        ],
      }),
    acts: [strike(BEAT * 1.5, 3.6, 4), strike(BEAT * 4, 5.6, 4)],
    camera: (t) => between({ at: [-3.2, 4, 4.4], look: [-0.3, 0, -1.2], fov: 42 }, { at: [1.4, 3.6, 4], look: [0.4, 0.1, -1.3], fov: 42 }, t / (BAR * 2)),
  },
  {
    name: "aurora",
    length: BEAT * 2,
    battle: () =>
      ready("2-5", 18, [[3, 2, "launcher", 3, "a"], [4, 2, "launcher", 3, "b"], [5, 4, "gun", 3, "a"], [3, 4, "coil", 3, "a"], [6, 4, "launcher", 3, "a"]], 9),
    camera: (t) => between({ at: [-2.5, 3.2, 4.5], look: [0.6, 0.5, -2.5], fov: 44 }, { at: [-1.5, 3, 4], look: [0.6, 0.5, -2.5], fov: 44 }, t),
  },
  {
    name: "magma",
    length: BEAT * 2,
    battle: () =>
      ready("3-3", 16, [[3, 2, "flamer", 3, "a"], [3, 4, "flamer", 3, "b"], [5, 4, "flamer", 3, "a"], [5, 5, "howitzer", 3, "a"], [5, 7, "gun", 3, "a"]], 10),
    camera: (t) => between({ at: [3, 3.4, 3.4], look: [0, 0, -1.2], fov: 42 }, { at: [2, 3, 3], look: [0, 0, -1.2], fov: 42 }, t),
  },
  {
    name: "steel",
    length: BEAT * 2,
    battle: () =>
      ready("4-1", 15, [[3, 4, "lance", 3, "a"], [5, 4, "coil", 3, "a"], [5, 2, "lance", 3, "b"], [7, 4, "launcher", 3, "a"], [3, 2, "gun", 3, "a"]], 9),
    camera: (t) => between({ at: [-3, 3, 3.2], look: [0.3, 0.2, -1.6], fov: 42 }, { at: [-2, 2.8, 2.8], look: [0.3, 0.2, -1.6], fov: 42 }, t),
  },
  {
    // 章のボスが歩いてくる。集中砲火のあと、軌道砲撃でとどめ。壊れるところはゆっくり見せる
    name: "boss",
    length: BAR * 4,
    battle: () => {
      const battle = ready("3-5", 19, [], 16.5, {
        late: [
          [2, 3, "coil", 3, "a"],
          [3, 3, "gun", 3, "a"],
          [4, 3, "lance", 3, "b"],
          [5, 3, "gun", 3, "a"],
          [1, 3, "coil", 3, "b"],
          [3, 1, "howitzer", 3, "a"],
          [5, 1, "gun", 3, "a"],
          [7, 1, "launcher", 3, "a"],
        ],
      });
      const boss = bossOf(battle);
      boss.hp = boss.maxHp * 0.42;
      return battle;
    },
    acts: [
      skill(BEAT * 4, "overdrive"),
      {
        t: KILL,
        run: (battle) => {
          const boss = bossOf(battle);
          boss.hp = 1;
          battle.skills.strike = 0;
          fireSkill(battle, "strike", { x: boss.x, y: boss.y });
        },
      },
    ],
    speed: (t) => (t >= KILL && t < KILL + BEAT * 4 ? 0.26 : 1),
    camera: (t, battle) => {
      const boss = bossOf(battle);
      if (boss) bossX = boss.x - 4;
      const k = ease((t - BEAT * 3) / (BEAT * 3));
      const face: Shot = { at: [bossX + 4.1 - t * 0.25, 1.1, -2.5], look: [bossX, 1.05, -3], fov: 40 };
      const turn = (t - BEAT * 5) * 0.09;
      const side: Shot = { at: [bossX + 1.2 - turn * 3, 2.9, 2.5], look: [bossX + 0.1, 0.75, -3], fov: 42 };
      const pull: Shot = { at: [bossX + 0.4, 4.2, 4.2], look: [bossX, 0.8, -3], fov: 44 };
      return between(between(face, side, k), pull, ease((t - KILL) / (BEAT * 5)));
    },
  },
];
