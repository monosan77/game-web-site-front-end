// ステージの敵の出し方。最初の5面は全員同じ並び、そのあとは用意した並びをランダムにつないだ面が続く
import {
  ENDLESS_DENSITY_MIN,
  ENDLESS_DENSITY_STEP,
  ENDLESS_FIRE_MAX,
  ENDLESS_FIRE_STEP,
  ENDLESS_HP_MAX,
  ENDLESS_HP_STEP,
  ENDLESS_SPEED_MAX,
  ENDLESS_SPEED_STEP,
} from "@/app/play/[slug]/_games/starShooter/constants";
import type { EnemyKind } from "@/app/play/[slug]/_games/starShooter/enemies";

export type Spawn = {
  // ステージが始まってからの秒数
  at: number;
  kind: EnemyKind;
  // 出てくる横の位置（画面の幅に対する割合）。横から入る敵（スウーパー）は 0 なら左、1 なら右から
  x: number;
  // 横から入る敵の入ってくる高さ・止まる敵の止まる高さ（画面の高さに対する割合）
  y?: number;
  // 倒すと武器のアイテムを落とす（金色に光って見える）
  carrier?: boolean;
  // 撃たない（序盤の面で、慣れるまで弾を減らす）
  quiet?: boolean;
};

export type StageDef = {
  name: string;
  // 雑魚が出てくる時間（秒）。このあとボスが出る
  duration: number;
  spawns: Spawn[];
  bossHp: number;
  // 敵の弾の速さの倍率（序盤の面ほど遅い）
  bulletSpeed: number;
};

type Random = () => number;

// 横に並べて同時に出す。carrier は倒すとアイテムを落とす敵の番号
function line(at: number, kind: EnemyKind, xs: number[], carrier?: number): Spawn[] {
  return xs.map((x, i) => ({ at, kind, x, carrier: i === carrier }));
}

// 同じ位置から間隔を空けて縦に続けて出す
function column(at: number, kind: EnemyKind, x: number, count: number, gap: number, carrier?: number): Spawn[] {
  return Array.from({ length: count }, (_, i) => ({ at: at + i * gap, kind, x, carrier: i === carrier }));
}

// V字の隊列。真ん中が先に出て、外側ほど少し遅れて出る
function vee(at: number, kind: EnemyKind, center: number, count: number, carrier?: number): Spawn[] {
  return Array.from({ length: count }, (_, i) => {
    const offset = Math.ceil(i / 2) * (i % 2 === 0 ? 1 : -1);
    return { at: at + Math.abs(offset) * 0.18, kind, x: center + offset * 0.09, carrier: i === carrier };
  });
}

// 画面の横（side: left / right）から、続けて弧を描いて入ってくる編隊。quiet なら撃たない
function swoop(
  at: number,
  side: "left" | "right",
  count: number,
  gap: number,
  y: number,
  { carrier, quiet = false }: { carrier?: number; quiet?: boolean } = {},
): Spawn[] {
  return Array.from({ length: count }, (_, i) => ({
    at: at + i * gap,
    kind: "swooper" as const,
    x: side === "left" ? 0 : 1,
    y,
    carrier: i === carrier,
    quiet,
  }));
}

const STAGE_DURATION = 36;

// アイテムを落とす敵は各面3体。1体目は最初の数秒で倒せる位置に置く（取るまでが退屈にならないように）。
// 1面は慣らし: 敵を少なめにし、横から来る敵は撃たず、撃つのはウィーバーとガンナー1体だけ。敵の弾も遅い
const FIXED_STAGES: StageDef[] = [
  {
    name: "はじまり",
    duration: STAGE_DURATION,
    bossHp: 220,
    bulletSpeed: 0.75,
    spawns: [
      ...swoop(1, "left", 4, 0.3, 0.12, { carrier: 3, quiet: true }),
      ...column(3.5, "drone", 0.3, 3, 0.4),
      ...column(3.7, "drone", 0.7, 3, 0.4),
      ...line(6.5, "weaver", [0.3, 0.7]),
      ...swoop(9, "right", 4, 0.3, 0.15, { quiet: true }),
      ...vee(11, "drone", 0.5, 5),
      ...line(14, "weaver", [0.2, 0.5, 0.8], 1),
      ...swoop(16.5, "left", 5, 0.25, 0.12, { quiet: true }),
      ...column(19, "drone", 0.25, 4, 0.35),
      ...column(19.3, "drone", 0.75, 4, 0.35),
      ...line(22, "weaver", [0.5]),
      ...vee(24, "drone", 0.5, 7),
      ...line(26.5, "gunner", [0.5], 0),
      ...swoop(29, "right", 5, 0.25, 0.12, { quiet: true }),
      ...line(31.5, "weaver", [0.25, 0.75]),
      ...vee(33.5, "drone", 0.5, 7),
    ],
  },
  {
    name: "うちかえし",
    duration: STAGE_DURATION,
    bossHp: 280,
    bulletSpeed: 0.85,
    spawns: [
      ...swoop(1, "right", 5, 0.25, 0.12, { carrier: 4 }),
      ...line(3, "gunner", [0.3, 0.7]),
      ...vee(5, "drone", 0.5, 7),
      ...line(7, "sprayer", [0.5]),
      ...swoop(9, "left", 6, 0.22, 0.15),
      ...column(11, "drone", 0.15, 5, 0.3),
      ...column(11, "drone", 0.85, 5, 0.3),
      ...line(13, "gunner", [0.2, 0.5, 0.8], 1),
      ...line(16, "weaver", [0.2, 0.4, 0.6, 0.8]),
      ...swoop(18, "left", 5, 0.22, 0.1),
      ...swoop(18.5, "right", 5, 0.22, 0.2),
      ...line(21, "sprayer", [0.5]),
      ...vee(24, "drone", 0.5, 9),
      ...line(26, "gunner", [0.25, 0.75], 0),
      ...swoop(28, "right", 6, 0.2, 0.12),
      ...line(30, "weaver", [0.15, 0.5, 0.85]),
      ...line(31, "gunner", [0.5]),
      ...vee(33, "drone", 0.3, 5),
      ...vee(33.5, "drone", 0.7, 5),
    ],
  },
  {
    name: "かたいやつ",
    duration: STAGE_DURATION,
    bossHp: 340,
    bulletSpeed: 0.95,
    spawns: [
      ...vee(1, "drone", 0.5, 7, 3),
      ...line(3, "tank", [0.5]),
      ...swoop(5, "left", 6, 0.22, 0.12),
      ...swoop(5.5, "right", 6, 0.22, 0.18),
      ...line(8, "gunner", [0.2, 0.8]),
      ...line(10, "tank", [0.25, 0.75], 0),
      ...column(12, "drone", 0.5, 6, 0.3),
      ...line(14, "sprayer", [0.3, 0.7]),
      ...line(17, "weaver", [0.1, 0.3, 0.5, 0.7, 0.9]),
      ...line(19, "tank", [0.5]),
      ...swoop(19.5, "left", 5, 0.22, 0.1),
      ...swoop(20, "right", 5, 0.22, 0.1),
      ...line(23, "gunner", [0.2, 0.5, 0.8]),
      ...vee(25, "drone", 0.5, 9, 4),
      ...line(27, "sprayer", [0.5]),
      ...line(28, "tank", [0.2, 0.8]),
      ...swoop(30, "left", 6, 0.2, 0.15),
      ...line(32, "gunner", [0.35, 0.65]),
      ...line(33, "weaver", [0.2, 0.8]),
    ],
  },
  {
    name: "とつげき",
    duration: STAGE_DURATION,
    bossHp: 400,
    bulletSpeed: 1,
    spawns: [
      ...swoop(1, "left", 5, 0.25, 0.12, { carrier: 4 }),
      ...line(3, "dasher", [0.2, 0.8]),
      ...line(4, "dasher", [0.4, 0.6]),
      ...line(6, "gunner", [0.3, 0.7]),
      ...vee(8, "drone", 0.5, 7),
      ...line(9.5, "dasher", [0.15, 0.5, 0.85], 1),
      ...line(12, "sprayer", [0.5]),
      ...swoop(12.5, "right", 6, 0.2, 0.15),
      ...line(15, "tank", [0.5]),
      ...line(16, "dasher", [0.2, 0.8]),
      ...line(18, "weaver", [0.1, 0.3, 0.5, 0.7, 0.9]),
      ...line(20, "dasher", [0.25, 0.5, 0.75]),
      ...line(22, "gunner", [0.2, 0.5, 0.8], 1),
      ...swoop(24, "left", 6, 0.2, 0.1),
      ...swoop(24, "right", 6, 0.2, 0.2),
      ...line(27, "sprayer", [0.3, 0.7]),
      ...line(28, "dasher", [0.15, 0.85]),
      ...vee(30, "drone", 0.5, 9),
      ...line(32, "tank", [0.3, 0.7]),
      ...line(33, "dasher", [0.5]),
    ],
  },
  {
    name: "総力戦",
    duration: STAGE_DURATION,
    bossHp: 470,
    bulletSpeed: 1,
    spawns: [
      ...swoop(1, "left", 6, 0.2, 0.1, { carrier: 5 }),
      ...swoop(1.3, "right", 6, 0.2, 0.18),
      ...line(3, "gunner", [0.2, 0.5, 0.8]),
      ...line(5, "sprayer", [0.3, 0.7]),
      ...line(7, "dasher", [0.2, 0.4, 0.6, 0.8]),
      ...line(9, "tank", [0.5]),
      ...vee(9.5, "drone", 0.5, 9),
      ...line(12, "sprayer", [0.5], 0),
      ...line(12.5, "gunner", [0.15, 0.85]),
      ...swoop(14, "left", 7, 0.18, 0.12),
      ...swoop(14.5, "right", 7, 0.18, 0.12),
      ...line(17, "tank", [0.25, 0.75]),
      ...line(19, "weaver", [0.1, 0.3, 0.5, 0.7, 0.9]),
      ...line(21, "dasher", [0.15, 0.35, 0.65, 0.85]),
      ...line(23, "sprayer", [0.2, 0.8]),
      ...line(24, "gunner", [0.5], 0),
      ...column(26, "drone", 0.3, 6, 0.25),
      ...column(26, "drone", 0.7, 6, 0.25),
      ...line(28, "tank", [0.5]),
      ...swoop(29, "left", 6, 0.2, 0.1),
      ...line(31, "gunner", [0.2, 0.5, 0.8]),
      ...line(32, "dasher", [0.3, 0.7]),
      ...vee(33.5, "drone", 0.5, 9),
    ],
  },
];

export const FIXED_STAGE_COUNT = FIXED_STAGES.length;

// エンドレスでつなぐ並び。at は並びの始まりからの秒数、length はこの並びにかける時間（秒）
type Pattern = { length: number; make: (at: number, random: Random) => Spawn[] };

function pick<T>(items: T[], random: Random): T {
  return items[Math.floor(random() * items.length)];
}

const SIDES: ("left" | "right")[] = ["left", "right"];

// エンドレスの並びの間隔の基本の倍率（固定の5面と同じくらいの混み具合から始める）
const ENDLESS_BASE_GAP = 0.75;

const ENDLESS_PATTERNS: Pattern[] = [
  {
    length: 2.5,
    make: (at, random) => [...vee(at, "drone", pick([0.3, 0.5, 0.7], random), 7), ...line(at + 0.5, "gunner", [0.5])],
  },
  { length: 2.5, make: (at, random) => swoop(at, pick(SIDES, random), 6, 0.2, pick([0.1, 0.15, 0.2], random)) },
  {
    length: 3,
    make: (at, random) => [
      ...line(at, "sprayer", [pick([0.25, 0.75], random)]),
      ...swoop(at + 0.5, pick(SIDES, random), 5, 0.2, 0.15),
    ],
  },
  { length: 3, make: (at) => [...swoop(at, "left", 5, 0.22, 0.12), ...swoop(at + 0.4, "right", 5, 0.22, 0.18)] },
  { length: 2.5, make: (at) => [...column(at, "drone", 0.2, 5, 0.3), ...column(at, "drone", 0.8, 5, 0.3)] },
  {
    length: 3,
    make: (at, random) =>
      line(
        at,
        "weaver",
        pick(
          [
            [0.25, 0.5, 0.75],
            [0.1, 0.3, 0.5, 0.7, 0.9],
          ],
          random,
        ),
      ),
  },
  {
    length: 3,
    make: (at, random) =>
      line(
        at,
        "gunner",
        pick(
          [
            [0.3, 0.7],
            [0.2, 0.5, 0.8],
          ],
          random,
        ),
      ),
  },
  {
    length: 3.5,
    make: (at, random) => [...line(at, "sprayer", [pick([0.3, 0.5, 0.7], random)]), ...vee(at + 1, "drone", 0.5, 5)],
  },
  {
    length: 4,
    make: (at, random) => [
      ...line(at, "tank", [pick([0.3, 0.5, 0.7], random)]),
      ...swoop(at + 0.8, pick(SIDES, random), 5, 0.22, 0.15),
    ],
  },
  {
    length: 3,
    make: (at, random) =>
      line(
        at,
        "dasher",
        pick(
          [
            [0.2, 0.5, 0.8],
            [0.15, 0.4, 0.6, 0.85],
          ],
          random,
        ),
      ),
  },
  { length: 3.5, make: (at) => [...line(at, "gunner", [0.5]), ...line(at + 1, "dasher", [0.2, 0.8])] },
];

// 画面に出すステージの名前（エンドレスの面を作らずに名前だけ返す）
export function stageName(stage: number): string {
  return stage <= FIXED_STAGES.length ? FIXED_STAGES[stage - 1].name : "エンドレス";
}

// 敵の速さ・硬さ・撃つ頻度の倍率と、並びの間隔の倍率（小さいほど敵が多い）。固定の面では 1、エンドレスでは1面ごとに変わる
export function difficultyAt(stage: number): { speed: number; hp: number; fire: number; gap: number } {
  const n = Math.max(0, stage - FIXED_STAGES.length);
  return {
    speed: Math.min(1 + ENDLESS_SPEED_STEP * n, ENDLESS_SPEED_MAX),
    hp: Math.min(1 + ENDLESS_HP_STEP * n, ENDLESS_HP_MAX),
    fire: Math.min(1 + ENDLESS_FIRE_STEP * n, ENDLESS_FIRE_MAX),
    gap: Math.max(1 - ENDLESS_DENSITY_STEP * n, ENDLESS_DENSITY_MIN),
  };
}

// 固定の面のあとに出す面。並びをランダムにつなぎ（面が進むほど間を詰める）、約12秒ごとの並びの先頭の敵にアイテムを持たせる
function endlessStage(stage: number, random: Random): StageDef {
  const { gap } = difficultyAt(stage);
  const spawns: Spawn[] = [];
  let at = 1;
  let nextCarrierAt = 0;
  while (at < STAGE_DURATION - 2) {
    const pattern = pick(ENDLESS_PATTERNS, random);
    const made = pattern.make(at, random);
    if (at >= nextCarrierAt) {
      made[0] = { ...made[0], carrier: true };
      nextCarrierAt += 12;
    }
    spawns.push(...made);
    at += pattern.length * gap * ENDLESS_BASE_GAP;
  }
  return {
    name: stageName(stage),
    duration: STAGE_DURATION,
    spawns,
    bossHp: FIXED_STAGES[FIXED_STAGES.length - 1].bossHp,
    bulletSpeed: 1,
  };
}

// ステージ番号（1 始まり）の定義。敵は出る時刻の順に並べる（並びを重ねて書いても、出番が遅れないように）
export function stageAt(stage: number, random: Random = Math.random): StageDef {
  const def = stage <= FIXED_STAGES.length ? FIXED_STAGES[stage - 1] : endlessStage(stage, random);
  return { ...def, spawns: [...def.spawns].sort((a, b) => a.at - b.at) };
}
