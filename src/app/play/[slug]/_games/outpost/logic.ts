import {
  COLS,
  DIFFICULTIES,
  EARLY_GOLD_PER_SECOND,
  ROWS,
  SELL_RATE,
  STAR_LOSS,
  WAVE_GOLD,
  WAVE_INTERVAL,
  WAVE_INTERVAL_CLEARED,
  type DifficultyKey,
} from "@/app/play/[slug]/_games/outpost/constants";
import { ENEMIES, type EnemyKind } from "@/app/play/[slug]/_games/outpost/enemies";
import type { Cell, Stage } from "@/app/play/[slug]/_games/outpost/stages";
import {
  evolveCost,
  MAX_LEVEL,
  TOWERS,
  towerStats,
  upgradeCost,
  type Branch,
  type TowerKind,
  type TowerStats,
} from "@/app/play/[slug]/_games/outpost/towers";
import { toBonus, type Bonus, type UpgradeLevels } from "@/app/play/[slug]/_games/outpost/upgrades";

export type Point = { x: number; y: number };
// 曲がり角と、そこまでの道のり。total は全体の長さ
export type Route = { points: readonly Cell[]; lengths: readonly number[]; total: number };

export type Enemy = Point & {
  id: number;
  kind: EnemyKind;
  hp: number;
  maxHp: number;
  // 進んだ道のりと、通っている道
  distance: number;
  route: Route;
  // 向き（描くときに使う）
  dir: Point;
  slow: number;
  slowLeft: number;
  stunLeft: number;
  weaken: number;
  weakenLeft: number;
  meltLeft: number;
  // 回復・仲間を呼ぶまでの時間
  skillLeft: number;
  // 当たった直後に光らせる残り時間
  flash: number;
  gone: boolean;
};

// 狙う相手。first は基地にいちばん近い敵、strong は体力のいちばん多い敵
export type Aim = "first" | "strong";

export type Tower = Point & {
  id: number;
  kind: TowerKind;
  level: number;
  branch: Branch | null;
  // かけた資材の合計（売るときに使う）
  spent: number;
  aim: Aim;
  wait: number;
  // 最後に撃った向き（ラジアン）と、撃った直後の動きの残り時間
  angle: number;
  recoil: number;
  target: Enemy | null;
  streak: number;
};

export type Shot = Point & {
  kind: TowerKind;
  target: Enemy;
  // 狙った場所（敵が消えたら、最後にいた場所へ飛ぶ）
  goal: Point;
  from: Point;
  speed: number;
  damage: number;
  stats: TowerStats;
};

type Spawn = { at: number; kind: EnemyKind; path: number };

// 画面と音のための、起きたことの記録
export type BattleEvent =
  | { type: "fire"; kind: TowerKind; branch: Branch | null; from: Point; to: Point }
  | { type: "blast"; at: Point; radius: number; stun: boolean }
  | { type: "frost"; at: Point; radius: number }
  | { type: "aura"; at: Point; radius: number }
  | { type: "hit"; at: Point; kind: TowerKind }
  | { type: "die"; at: Point; kind: EnemyKind; gold: number }
  | { type: "heal"; at: Point; radius: number }
  | { type: "summon"; at: Point }
  | { type: "leak"; at: Point; damage: number }
  | { type: "wave"; index: number }
  | { type: "won" }
  | { type: "lost" };

export type Battle = {
  stage: Stage;
  difficulty: DifficultyKey;
  bonus: Bonus;
  routes: Route[];
  airRoutes: Route[];
  blocked: Set<string>;
  time: number;
  gold: number;
  lives: number;
  maxLives: number;
  // 始まった波の数（0 なら、まだ始まっていない）
  wave: number;
  // 次の波まで。null は数えていない（始める前・敵が出ている途中・最後の波）
  nextIn: number | null;
  // 波を呼ぶのを待っている（始めた直後・続きから始めた直後）
  waiting: boolean;
  // 今の波が始まる直前の状態（続きから始めるときに使う）
  saved: Snapshot | null;
  spawns: Spawn[];
  enemies: Enemy[];
  towers: Tower[];
  shots: Shot[];
  events: BattleEvent[];
  result: "won" | "lost" | null;
  nextId: number;
};

// 途中でやめても続きから始められるように覚えておくもの（波が始まる直前の状態）
export type Snapshot = {
  stageId: string;
  difficulty: DifficultyKey;
  wave: number;
  gold: number;
  lives: number;
  towers: Pick<Tower, "x" | "y" | "kind" | "level" | "branch" | "spent" | "aim">[];
};

const cellKey = (x: number, y: number) => `${x},${y}`;

export function makeRoute(points: readonly Cell[]): Route {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  return { points, lengths, total: lengths[lengths.length - 1] };
}

export function pointOn({ points, lengths, total }: Route, distance: number): Point & { dir: Point } {
  const d = Math.min(Math.max(distance, 0), total);
  let i = 1;
  while (i < points.length - 1 && lengths[i] < d) i++;
  const [ax, ay] = points[i - 1];
  const [bx, by] = points[i];
  const length = lengths[i] - lengths[i - 1];
  const t = (d - lengths[i - 1]) / length;
  return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, dir: { x: (bx - ax) / length, y: (by - ay) / length } };
}

// 道が通っているマス
export function roadCells(stage: Stage): Set<string> {
  const cells = new Set<string>();
  for (const points of stage.paths) {
    const route = makeRoute(points);
    for (let d = 0; d <= route.total; d++) {
      const { x, y } = pointOn(route, d);
      cells.add(cellKey(Math.round(x), Math.round(y)));
    }
  }
  return cells;
}

export function createBattle(
  stage: Stage,
  difficulty: DifficultyKey,
  levels: UpgradeLevels,
  snapshot: Snapshot | null = null,
): Battle {
  const bonus = toBonus(levels);
  const blocked = roadCells(stage);
  stage.decor.forEach((row, y) => [...row].forEach((mark, x) => mark !== "." && blocked.add(cellKey(x, y))));
  const maxLives = (DIFFICULTIES.find((d) => d.key === difficulty)?.lives ?? 20) + bonus.lives;
  const battle: Battle = {
    stage,
    difficulty,
    bonus,
    routes: stage.paths.map(makeRoute),
    // 空の敵は、入口から基地までまっすぐ飛ぶ
    airRoutes: stage.paths.map((points) => makeRoute([points[0], points[points.length - 1]])),
    blocked,
    time: 0,
    gold: stage.gold + bonus.gold,
    lives: maxLives,
    maxLives,
    wave: 0,
    nextIn: null,
    waiting: true,
    saved: null,
    spawns: [],
    enemies: [],
    towers: [],
    shots: [],
    events: [],
    result: null,
    nextId: 1,
  };
  if (snapshot) {
    battle.wave = snapshot.wave;
    battle.gold = snapshot.gold;
    battle.lives = Math.min(snapshot.lives, maxLives);
    battle.towers = snapshot.towers.map((tower) => ({ ...newTower(battle, tower.kind, tower.x, tower.y), ...tower }));
  }
  return battle;
}

export const takeSnapshot = (battle: Battle): Snapshot => ({
  stageId: battle.stage.id,
  difficulty: battle.difficulty,
  wave: battle.wave,
  gold: battle.gold,
  lives: battle.lives,
  towers: battle.towers.map(({ x, y, kind, level, branch, spent, aim }) => ({
    x,
    y,
    kind,
    level,
    branch,
    spent,
    aim,
  })),
});

const newTower = (battle: Battle, kind: TowerKind, x: number, y: number): Tower => ({
  id: battle.nextId++,
  kind,
  x,
  y,
  level: 1,
  branch: null,
  spent: TOWERS[kind].cost,
  aim: "first",
  wait: 0.2,
  angle: -Math.PI / 2,
  recoil: 0,
  target: null,
  streak: 0,
});

export const towerAt = (battle: Battle, x: number, y: number) => battle.towers.find((t) => t.x === x && t.y === y);

export const canBuildAt = (battle: Battle, x: number, y: number) =>
  x >= 0 && y >= 0 && x < COLS && y < ROWS && !battle.blocked.has(cellKey(x, y)) && !towerAt(battle, x, y);

// はじめの砲台を置くのによいマス（射程の中に、道がいちばん長く入るところ）。お手本と、はじめに見せる場所に使う
export function bestSpot(battle: Battle, kind: TowerKind): Point {
  const { range } = statsOf(battle, { kind, level: 1, branch: null });
  const road = battle.routes.flatMap((route) =>
    Array.from({ length: Math.floor(route.total * 2) }, (_, i) => pointOn(route, i / 2)),
  );
  let best = { x: Math.floor(COLS / 2), y: Math.floor(ROWS / 2), seen: -1 };
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (!canBuildAt(battle, x, y)) continue;
      const seen = road.filter((at) => Math.hypot(at.x - x, at.y - y) <= range).length;
      if (seen > best.seen) best = { x, y, seen };
    }
  }
  return { x: best.x, y: best.y };
}

// 永久強化を足した、今の強さ
export function statsOf(battle: Battle, tower: Pick<Tower, "kind" | "level" | "branch">): TowerStats {
  const base = towerStats(tower.kind, tower.level, tower.branch);
  return {
    ...base,
    damage: base.damage * battle.bonus.damage[tower.kind],
    range: base.range * battle.bonus.range,
    slowTime: base.slowTime && base.slowTime * battle.bonus.slowTime,
  };
}

export function build(battle: Battle, kind: TowerKind, x: number, y: number): Tower | null {
  const { cost } = TOWERS[kind];
  if (battle.result || battle.gold < cost || !battle.stage.towers.includes(kind) || !canBuildAt(battle, x, y)) {
    return null;
  }
  battle.gold -= cost;
  const tower = newTower(battle, kind, x, y);
  battle.towers.push(tower);
  return tower;
}

// 次の段階にかかる資材。3段階目の次は進化（branch を選ぶ）。もう強くできないときは null
export function nextCost(tower: Tower): number | null {
  if (tower.branch) return null;
  return tower.level < MAX_LEVEL ? upgradeCost(tower.kind, tower.level) : evolveCost(tower.kind);
}

export function upgrade(battle: Battle, tower: Tower, branch: Branch | null = null): boolean {
  const cost = nextCost(tower);
  const evolving = tower.level === MAX_LEVEL;
  if (battle.result || cost === null || battle.gold < cost || evolving !== (branch !== null)) return false;
  battle.gold -= cost;
  tower.spent += cost;
  if (branch) tower.branch = branch;
  else tower.level++;
  return true;
}

export const sellPrice = (tower: Tower) => Math.floor(tower.spent * SELL_RATE);

export function sell(battle: Battle, tower: Tower) {
  if (battle.result) return;
  battle.gold += sellPrice(tower);
  battle.towers = battle.towers.filter((t) => t !== tower);
}

export const canCallWave = (battle: Battle) =>
  !battle.result && battle.spawns.length === 0 && battle.wave < battle.stage.waves.length;

// 今呼ぶと、早く呼んだお礼にもらえる資材
export const earlyGold = (battle: Battle) => Math.floor((battle.nextIn ?? 0) * EARLY_GOLD_PER_SECOND);

export function callWave(battle: Battle) {
  if (!canCallWave(battle)) return;
  battle.saved = takeSnapshot(battle);
  battle.waiting = false;
  battle.gold += earlyGold(battle);
  if (battle.wave > 0) battle.gold += WAVE_GOLD.base + WAVE_GOLD.step * battle.wave;
  battle.spawns = battle.stage.waves[battle.wave]
    .flatMap(({ kind, count, gap, after, path }) =>
      Array.from({ length: count }, (_, i) => ({ at: battle.time + after + gap * i, kind, path })),
    )
    .sort((a, b) => a.at - b.at);
  battle.wave++;
  battle.nextIn = null;
  battle.events.push({ type: "wave", index: battle.wave });
}

function spawn(battle: Battle, kind: EnemyKind, path: number, distance = 0, route?: Route) {
  const type = ENEMIES[kind];
  const { stage } = battle;
  const difficulty = DIFFICULTIES.find((d) => d.key === battle.difficulty) ?? DIFFICULTIES[0];
  const hp = Math.round(type.hp * stage.hp * (1 + stage.waveHp * (battle.wave - 1)) * difficulty.hp);
  const way = route ?? (type.flying ? battle.airRoutes : battle.routes)[path];
  battle.enemies.push({
    id: battle.nextId++,
    kind,
    hp,
    maxHp: hp,
    distance,
    route: way,
    ...pointOn(way, distance),
    slow: 0,
    slowLeft: 0,
    stunLeft: 0,
    weaken: 0,
    weakenLeft: 0,
    meltLeft: 0,
    skillLeft: type.heal?.every ?? type.summon?.every ?? 0,
    flash: 0,
    gone: false,
  });
}

const distanceTo = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

function hurt(battle: Battle, enemy: Enemy, damage: number, kind: TowerKind, stats: TowerStats) {
  if (enemy.gone) return;
  const type = ENEMIES[enemy.kind];
  const armor = TOWERS[kind].physical && enemy.meltLeft <= 0 ? type.armor : 0;
  enemy.hp -= damage * (1 - armor) * (enemy.weakenLeft > 0 ? 1 + enemy.weaken : 1);
  enemy.flash = 0.1;
  // ボスには、遅くする・気絶の効きを半分にする
  const resist = type.boss ? 0.5 : 1;
  if (stats.slow && stats.slowTime) {
    const slow = stats.slow * resist;
    if (enemy.slowLeft <= 0 || slow >= enemy.slow) {
      enemy.slow = slow;
      enemy.slowLeft = stats.slowTime;
    }
  }
  if (stats.stun) enemy.stunLeft = Math.max(enemy.stunLeft, stats.stun * resist);
  if (stats.weaken) {
    enemy.weaken = stats.weaken;
    enemy.weakenLeft = stats.slowTime ?? 2;
  }
  if (stats.melt) enemy.meltLeft = stats.melt;
  if (enemy.hp > 0) return;

  enemy.gone = true;
  const gold = Math.max(1, Math.round(type.gold * battle.bonus.bounty));
  battle.gold += gold;
  battle.events.push({ type: "die", at: { x: enemy.x, y: enemy.y }, kind: enemy.kind, gold });
  for (let i = 0; i < (type.split ?? 0); i++) {
    spawn(battle, "crawler", 0, Math.max(0, enemy.distance - 0.35 + i * 0.35), enemy.route);
  }
}

function moveEnemies(battle: Battle, dt: number) {
  const speedRate = DIFFICULTIES.find((d) => d.key === battle.difficulty)?.speed ?? 1;
  // 途中で呼ばれた仲間は、次の回から動かす
  for (const enemy of [...battle.enemies]) {
    const type = ENEMIES[enemy.kind];
    enemy.flash = Math.max(0, enemy.flash - dt);
    enemy.slowLeft -= dt;
    enemy.weakenLeft -= dt;
    enemy.meltLeft -= dt;
    if (enemy.stunLeft > 0) {
      enemy.stunLeft -= dt;
      continue;
    }
    if (type.heal || type.summon) {
      enemy.skillLeft -= dt;
      if (enemy.skillLeft <= 0) {
        if (type.heal) {
          const { every, radius, rate } = type.heal;
          enemy.skillLeft = every;
          for (const other of battle.enemies) {
            if (!ENEMIES[other.kind].boss && distanceTo(enemy, other) <= radius) {
              other.hp = Math.min(other.maxHp, other.hp + other.maxHp * rate);
            }
          }
          battle.events.push({ type: "heal", at: { x: enemy.x, y: enemy.y }, radius });
        }
        if (type.summon) {
          const { every, kind, count } = type.summon;
          enemy.skillLeft = every;
          for (let i = 0; i < count; i++) spawn(battle, kind, 0, enemy.distance + 0.3 + i * 0.5, enemy.route);
          battle.events.push({ type: "summon", at: { x: enemy.x, y: enemy.y } });
        }
      }
    }
    enemy.distance += type.speed * speedRate * (enemy.slowLeft > 0 ? 1 - enemy.slow : 1) * dt;
    Object.assign(enemy, pointOn(enemy.route, enemy.distance));
    if (enemy.distance >= enemy.route.total) {
      enemy.gone = true;
      battle.lives = Math.max(0, battle.lives - type.damage);
      battle.events.push({ type: "leak", at: { x: enemy.x, y: enemy.y }, damage: type.damage });
    }
  }
}

function findTarget(battle: Battle, tower: Tower, range: number): Enemy | null {
  let best: Enemy | null = null;
  let bestValue = -Infinity;
  for (const enemy of battle.enemies) {
    if (enemy.gone || enemy.distance < 0.6) continue;
    if (ENEMIES[enemy.kind].flying && !TOWERS[tower.kind].air) continue;
    if (distanceTo(tower, enemy) > range) continue;
    const left = enemy.route.total - enemy.distance;
    // 冷却塔は、まだ遅くなっていない敵を先に狙う
    const value =
      (tower.aim === "strong" ? enemy.hp * 100 : 0) -
      left -
      (tower.kind === "cooler" && enemy.slowLeft > 0.4 ? 1000 : 0);
    if (value > bestValue) {
      best = enemy;
      bestValue = value;
    }
  }
  return best;
}

const SHOT_SPEED: Record<TowerKind, number> = { gun: 10, howitzer: 5.5, cooler: 7, coil: 0 };

function fireTowers(battle: Battle, dt: number) {
  for (const tower of battle.towers) {
    tower.wait -= dt;
    tower.recoil = Math.max(0, tower.recoil - dt);
    if (tower.wait > 0) continue;
    const stats = statsOf(battle, tower);
    const target = findTarget(battle, tower, stats.range);
    if (!target) {
      tower.target = null;
      continue;
    }
    tower.wait = stats.cooldown;
    tower.recoil = 0.18;
    tower.angle = Math.atan2(target.y - tower.y, target.x - tower.x);
    tower.streak = tower.target === target ? tower.streak + 1 : 0;
    tower.target = target;
    const from = { x: tower.x, y: tower.y };
    const to = { x: target.x, y: target.y };
    battle.events.push({ type: "fire", kind: tower.kind, branch: tower.branch, from, to });
    if (stats.aura) {
      battle.events.push({ type: "aura", at: from, radius: stats.range });
      for (const enemy of [...battle.enemies]) {
        if (distanceTo(tower, enemy) <= stats.range) hurt(battle, enemy, stats.damage, tower.kind, stats);
      }
    } else if (tower.kind === "coil") {
      const rate = 1 + Math.min(stats.rampMax ?? 0, (stats.ramp ?? 0) * tower.streak);
      hurt(battle, target, stats.damage * rate, "coil", stats);
      battle.events.push({ type: "hit", at: to, kind: "coil" });
    } else {
      battle.shots.push({
        ...from,
        kind: tower.kind,
        target,
        goal: to,
        from,
        speed: SHOT_SPEED[tower.kind] * (tower.branch === "b" && tower.kind === "gun" ? 2 : 1),
        damage: stats.damage,
        stats,
      });
    }
  }
}

function moveShots(battle: Battle, dt: number) {
  battle.shots = battle.shots.filter((shot) => {
    if (!shot.target.gone) shot.goal = { x: shot.target.x, y: shot.target.y };
    const left = distanceTo(shot, shot.goal);
    const move = shot.speed * dt;
    if (left > move) {
      shot.x += ((shot.goal.x - shot.x) / left) * move;
      shot.y += ((shot.goal.y - shot.y) / left) * move;
      return true;
    }
    const { splash } = shot.stats;
    if (splash) {
      for (const enemy of [...battle.enemies]) {
        if (ENEMIES[enemy.kind].flying && !TOWERS[shot.kind].air) continue;
        if (distanceTo(shot.goal, enemy) <= splash) hurt(battle, enemy, shot.damage, shot.kind, shot.stats);
      }
      battle.events.push(
        shot.kind === "cooler"
          ? { type: "frost", at: shot.goal, radius: splash }
          : { type: "blast", at: shot.goal, radius: splash, stun: Boolean(shot.stats.stun) },
      );
    } else {
      hurt(battle, shot.target, shot.damage, shot.kind, shot.stats);
      battle.events.push({ type: "hit", at: shot.goal, kind: shot.kind });
    }
    return false;
  });
}

// 時間を dt 秒だけ進める。起きたことは battle.events にたまる
export function step(battle: Battle, dt: number) {
  if (battle.result) return;
  battle.time += dt;
  while (battle.spawns.length > 0 && battle.spawns[0].at <= battle.time) {
    const { kind, path } = battle.spawns.shift() as Spawn;
    spawn(battle, kind, path);
  }
  moveEnemies(battle, dt);
  fireTowers(battle, dt);
  moveShots(battle, dt);
  battle.enemies = battle.enemies.filter((enemy) => !enemy.gone);

  if (battle.lives <= 0) {
    battle.result = "lost";
    battle.events.push({ type: "lost" });
    return;
  }
  if (battle.waiting || battle.spawns.length > 0) return;
  if (battle.wave < battle.stage.waves.length) {
    battle.nextIn = (battle.nextIn ?? WAVE_INTERVAL) - dt;
    if (battle.enemies.length === 0) battle.nextIn = Math.min(battle.nextIn, WAVE_INTERVAL_CLEARED);
    if (battle.nextIn <= 0) {
      battle.nextIn = 0;
      callWave(battle);
    }
  } else if (battle.enemies.length === 0) {
    battle.result = "won";
    battle.events.push({ type: "won" });
  }
}

export function starsOf(battle: Battle): number {
  if (battle.result !== "won") return 0;
  const lost = battle.maxLives - battle.lives;
  return lost <= STAR_LOSS[0] ? 3 : lost <= STAR_LOSS[1] ? 2 : 1;
}
