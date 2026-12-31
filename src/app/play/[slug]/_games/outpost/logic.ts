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
import {
  OVERDRIVE_RATE,
  OVERDRIVE_TIME,
  PULSE_TIME,
  SKILLS,
  STRIKE_DAMAGE,
  STRIKE_RADIUS,
  type SkillKey,
} from "@/app/play/[slug]/_games/outpost/skills";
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
  burn: number;
  burnLeft: number;
  // バリアが受け止められる残りの回数と、張り直すまでの時間
  shield: number;
  shieldLeft: number;
  // 地中にいる残り時間
  under: number;
  // 回復・仲間を呼ぶ・もぐる・砲台を止めるまでの時間
  healLeft: number;
  summonLeft: number;
  burrowLeft: number;
  jamLeft: number;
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
  // 管制塔から受けている、攻撃力と撃つ速さの上乗せ
  boost: number;
  haste: number;
  // 妨害されて撃てない残り時間
  jammed: number;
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
  | { type: "aura"; at: Point; radius: number; kind: TowerKind }
  | { type: "block"; at: Point; broken: boolean }
  | { type: "jam"; at: Point; radius: number }
  | { type: "burrow"; at: Point }
  | { type: "rage"; at: Point }
  | { type: "skill"; key: SkillKey; at: Point; radius: number }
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
  // 必殺技が使えるようになるまでの時間と、過給の残り時間
  skills: Record<SkillKey, number>;
  overdrive: number;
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
  skills?: Record<SkillKey, number>;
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
    skills: { strike: 0, pulse: 0, overdrive: 0, ...snapshot?.skills },
    overdrive: 0,
    result: null,
    nextId: 1,
  };
  if (snapshot) {
    battle.wave = snapshot.wave;
    battle.gold = snapshot.gold;
    battle.lives = Math.min(snapshot.lives, maxLives);
    battle.towers = snapshot.towers.map((tower) => ({ ...newTower(battle, tower.kind, tower.x, tower.y), ...tower }));
    linkTowers(battle);
  }
  return battle;
}

export const takeSnapshot = (battle: Battle): Snapshot => ({
  stageId: battle.stage.id,
  difficulty: battle.difficulty,
  wave: battle.wave,
  gold: battle.gold,
  lives: battle.lives,
  skills: { ...battle.skills },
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
  boost: 0,
  haste: 0,
  jammed: 0,
});

// 管制塔の効果を、まわりの砲台に配りなおす（重ねても、いちばん強いものだけが効く）
function linkTowers(battle: Battle) {
  const relays = battle.towers.filter(({ kind }) => kind === "relay").map((t) => ({ t, stats: statsOf(battle, t) }));
  for (const tower of battle.towers) {
    const near = tower.kind === "relay" ? [] : relays.filter(({ t, stats }) => distanceTo(t, tower) <= stats.range);
    tower.boost = Math.max(0, ...near.map(({ stats }) => stats.boost ?? 0));
    tower.haste = Math.max(0, ...near.map(({ stats }) => stats.haste ?? 0));
  }
}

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
    burn: base.burn && base.burn * battle.bonus.damage[tower.kind],
    boost: base.boost && base.boost + battle.bonus.boost,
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
  linkTowers(battle);
  return tower;
}

// 次の段階にかかる資材。3段階目の次は進化（branch を選ぶ）。もう強くできないときは null
export function nextCost(battle: Battle, tower: Tower): number | null {
  if (tower.branch) return null;
  if (tower.level < MAX_LEVEL) return upgradeCost(tower.kind, tower.level);
  return Math.round(evolveCost(tower.kind) * battle.bonus.evolveCost);
}

export function upgrade(battle: Battle, tower: Tower, branch: Branch | null = null): boolean {
  const cost = nextCost(battle, tower);
  const evolving = tower.level === MAX_LEVEL;
  if (battle.result || cost === null || battle.gold < cost || evolving !== (branch !== null)) return false;
  battle.gold -= cost;
  tower.spent += cost;
  if (branch) tower.branch = branch;
  else tower.level++;
  linkTowers(battle);
  return true;
}

export const sellPrice = (battle: Battle, tower: Tower) => Math.floor(tower.spent * (SELL_RATE + battle.bonus.salvage));

export function sell(battle: Battle, tower: Tower) {
  if (battle.result) return;
  battle.gold += sellPrice(battle, tower);
  battle.towers = battle.towers.filter((t) => t !== tower);
  linkTowers(battle);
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
  if (battle.wave > 0) {
    battle.gold += WAVE_GOLD.base + WAVE_GOLD.step * battle.wave + battle.bonus.supply;
    for (const tower of battle.towers) battle.gold += statsOf(battle, tower).income ?? 0;
  }
  battle.spawns = battle.stage.waves[battle.wave]
    .flatMap(({ kind, count, gap, after, path }) =>
      Array.from({ length: count }, (_, i) => ({ at: battle.time + after + gap * i, kind, path })),
    )
    .sort((a, b) => a.at - b.at);
  battle.wave++;
  battle.nextIn = null;
  battle.events.push({ type: "wave", index: battle.wave });
}

// 今の波の敵の、体力の倍率
function hpRate({ stage, wave, difficulty }: Battle) {
  const rate = DIFFICULTIES.find((d) => d.key === difficulty)?.hp ?? 1;
  return stage.hp * (1 + stage.waveHp * Math.max(0, wave - 1)) * rate;
}

function spawn(battle: Battle, kind: EnemyKind, path: number, distance = 0, route?: Route) {
  const type = ENEMIES[kind];
  const hp = Math.round(type.hp * hpRate(battle));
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
    burn: 0,
    burnLeft: 0,
    shield: type.shield?.hits ?? 0,
    shieldLeft: 0,
    under: 0,
    healLeft: type.heal?.every ?? Infinity,
    summonLeft: type.summon?.every ?? Infinity,
    burrowLeft: type.burrow?.every ?? Infinity,
    // 出てきてすぐには止めない
    jamLeft: type.jam?.every ?? Infinity,
    flash: 0,
    gone: false,
  });
}

const distanceTo = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

// 体力を減らし、なくなったら壊す
function wound(battle: Battle, enemy: Enemy, damage: number) {
  const type = ENEMIES[enemy.kind];
  const before = enemy.hp / enemy.maxHp;
  const rate = (enemy.weakenLeft > 0 ? 1 + enemy.weaken : 1) * (type.boss ? battle.bonus.bossDamage : 1);
  enemy.hp -= damage * rate;
  if (type.rage && before > type.rage.below && enemy.hp > 0 && enemy.hp / enemy.maxHp <= type.rage.below) {
    battle.events.push({ type: "rage", at: { x: enemy.x, y: enemy.y } });
  }
  if (enemy.hp > 0) return;

  enemy.gone = true;
  const gold = Math.max(1, Math.round(type.gold * battle.bonus.bounty));
  battle.gold += gold;
  battle.events.push({ type: "die", at: { x: enemy.x, y: enemy.y }, kind: enemy.kind, gold });
  for (let i = 0; i < (type.split ?? 0); i++) {
    spawn(battle, "crawler", 0, Math.max(0, enemy.distance - 0.35 + i * 0.35), enemy.route);
  }
}

function hurt(battle: Battle, enemy: Enemy, damage: number, kind: TowerKind, stats: TowerStats) {
  if (enemy.gone || enemy.under > 0) return;
  const type = ENEMIES[enemy.kind];
  if (enemy.shield > 0) {
    enemy.shield--;
    if (enemy.shield === 0) enemy.shieldLeft = type.shield?.every ?? Infinity;
    battle.events.push({ type: "block", at: { x: enemy.x, y: enemy.y }, broken: enemy.shield === 0 });
    return;
  }
  const armor = TOWERS[kind].physical && enemy.meltLeft <= 0 ? type.armor * (stats.pierce ?? 1) : 0;
  enemy.flash = 0.1;
  // ボスには、遅くする・気絶の効きを半分にする
  const resist = type.boss ? 0.5 : 1;
  if (stats.slow && stats.slowTime && !type.coldproof) {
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
  if (stats.burn && stats.burnTime) {
    enemy.burn = enemy.burnLeft > 0 ? Math.max(enemy.burn, stats.burn) : stats.burn;
    enemy.burnLeft = stats.burnTime;
  }
  wound(battle, enemy, damage * (1 - armor) * (type.flying ? (stats.airRate ?? 1) : 1));
}

// 敵の特技。止まっているあいだは使えない
function runAbilities(battle: Battle, enemy: Enemy, dt: number) {
  const type = ENEMIES[enemy.kind];
  const at = { x: enemy.x, y: enemy.y };
  if (type.heal && (enemy.healLeft -= dt) <= 0) {
    const { every, radius, rate } = type.heal;
    enemy.healLeft = every;
    for (const other of battle.enemies) {
      // 燃えている敵は直せない
      if (!ENEMIES[other.kind].boss && other.burnLeft <= 0 && distanceTo(enemy, other) <= radius) {
        other.hp = Math.min(other.maxHp, other.hp + other.maxHp * rate);
      }
    }
    battle.events.push({ type: "heal", at, radius });
  }
  if (type.summon && (enemy.summonLeft -= dt) <= 0) {
    const { every, kind, count } = type.summon;
    enemy.summonLeft = every;
    for (let i = 0; i < count; i++) spawn(battle, kind, 0, enemy.distance + 0.3 + i * 0.5, enemy.route);
    battle.events.push({ type: "summon", at });
  }
  if (type.jam && enemy.distance > 0.6 && (enemy.jamLeft -= dt) <= 0) {
    const { every, radius, time } = type.jam;
    enemy.jamLeft = every;
    for (const tower of battle.towers) {
      if (distanceTo(enemy, tower) <= radius) tower.jammed = Math.max(tower.jammed, time);
    }
    battle.events.push({ type: "jam", at, radius });
  }
  if (type.burrow && enemy.distance > 0.6 && (enemy.burrowLeft -= dt) <= 0) {
    enemy.burrowLeft = type.burrow.every + type.burrow.time;
    enemy.under = type.burrow.time;
    battle.events.push({ type: "burrow", at });
  }
  if (type.shield?.every && enemy.shield === 0 && (enemy.shieldLeft -= dt) <= 0) enemy.shield = type.shield.hits;
}

function moveEnemies(battle: Battle, dt: number) {
  const speedRate = DIFFICULTIES.find((d) => d.key === battle.difficulty)?.speed ?? 1;
  const leaders = battle.enemies.filter(({ kind }) => ENEMIES[kind].haste);
  // 途中で呼ばれた仲間は、次の回から動かす
  for (const enemy of [...battle.enemies]) {
    const type = ENEMIES[enemy.kind];
    enemy.flash = Math.max(0, enemy.flash - dt);
    enemy.slowLeft -= dt;
    enemy.weakenLeft -= dt;
    enemy.meltLeft -= dt;
    if (enemy.burnLeft > 0) {
      enemy.burnLeft -= dt;
      if (enemy.under <= 0) wound(battle, enemy, enemy.burn * dt);
      if (enemy.gone) continue;
    }
    if (enemy.stunLeft > 0) {
      enemy.stunLeft -= dt;
      continue;
    }
    if (enemy.under > 0) {
      enemy.under -= dt;
      if (enemy.under <= 0) battle.events.push({ type: "burrow", at: { x: enemy.x, y: enemy.y } });
    }
    runAbilities(battle, enemy, dt);
    const rage = type.rage && enemy.hp / enemy.maxHp <= type.rage.below ? type.rage.speed : 1;
    const haste = Math.max(
      0,
      ...leaders.map((leader) => {
        const { radius, rate } = ENEMIES[leader.kind].haste ?? { radius: 0, rate: 0 };
        return leader !== enemy && !leader.gone && distanceTo(leader, enemy) <= radius ? rate : 0;
      }),
    );
    const pace = speedRate * rage * (1 + haste) * (enemy.slowLeft > 0 ? 1 - enemy.slow : 1);
    enemy.distance += type.speed * pace * dt;
    Object.assign(enemy, pointOn(enemy.route, enemy.distance));
    if (enemy.distance >= enemy.route.total) {
      enemy.gone = true;
      battle.lives = Math.max(0, battle.lives - type.damage);
      battle.events.push({ type: "leak", at: { x: enemy.x, y: enemy.y }, damage: type.damage });
    }
  }
}

// 迷彩機は、すぐ近くか、管制塔のそば（効く範囲の2倍）でだけ見える
const isSeen = (battle: Battle, tower: Tower, enemy: Enemy) => {
  const { stealth } = ENEMIES[enemy.kind];
  return (
    !stealth ||
    distanceTo(tower, enemy) <= stealth ||
    battle.towers.some((t) => t.kind === "relay" && distanceTo(t, enemy) <= statsOf(battle, t).range * 2)
  );
};

function findTarget(battle: Battle, tower: Tower, range: number, skip: readonly Enemy[] = []): Enemy | null {
  let best: Enemy | null = null;
  let bestValue = -Infinity;
  for (const enemy of battle.enemies) {
    if (enemy.gone || enemy.under > 0 || enemy.distance < 0.6 || skip.includes(enemy)) continue;
    if (ENEMIES[enemy.kind].flying && !TOWERS[tower.kind].air) continue;
    if (distanceTo(tower, enemy) > range || !isSeen(battle, tower, enemy)) continue;
    const left = enemy.route.total - enemy.distance;
    // 冷却塔は、まだ遅くなっていない敵を先に狙う。誘導弾砲は、空の敵を先に狙う
    const value =
      (tower.aim === "strong" ? enemy.hp * 100 : 0) -
      left -
      (tower.kind === "cooler" && (enemy.slowLeft > 0.4 || ENEMIES[enemy.kind].coldproof) ? 1000 : 0) +
      (tower.kind === "launcher" && ENEMIES[enemy.kind].flying ? 1000 : 0);
    if (value > bestValue) {
      best = enemy;
      bestValue = value;
    }
  }
  return best;
}

// 0 は、弾を飛ばさず、撃ったときに当たる
const SHOT_SPEED: Record<TowerKind, number> = {
  gun: 10,
  howitzer: 5.5,
  cooler: 7,
  coil: 0,
  launcher: 5.5,
  flamer: 0,
  lance: 0,
  relay: 0,
};
// 加速砲の弾が当たる、線からの幅（マス）
const LANCE_WIDTH = 0.38;

// from から to へ伸ばした、長さ range の線に近い敵
function enemiesOnLine(battle: Battle, from: Point, to: Point, range: number) {
  const length = distanceTo(from, to) || 1;
  const [dx, dy] = [(to.x - from.x) / length, (to.y - from.y) / length];
  return battle.enemies.filter((enemy) => {
    const [x, y] = [enemy.x - from.x, enemy.y - from.y];
    const along = x * dx + y * dy;
    return along >= 0 && along <= range && Math.abs(x * dy - y * dx) <= LANCE_WIDTH;
  });
}

function fireTowers(battle: Battle, dt: number) {
  for (const tower of battle.towers) {
    tower.recoil = Math.max(0, tower.recoil - dt);
    if (tower.jammed > 0) {
      tower.jammed -= dt;
      continue;
    }
    if (tower.kind === "relay") continue;
    tower.wait -= dt * (1 + tower.haste) * (battle.overdrive > 0 ? OVERDRIVE_RATE : 1);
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
    let to = { x: target.x, y: target.y };
    const power = 1 + tower.boost;
    const damage = stats.damage * power;
    if (stats.burn) stats.burn *= power;
    if (tower.kind === "lance") {
      const length = distanceTo(from, to) || 1;
      to = {
        x: from.x + ((to.x - from.x) / length) * stats.range,
        y: from.y + ((to.y - from.y) / length) * stats.range,
      };
    }
    battle.events.push({ type: "fire", kind: tower.kind, branch: tower.branch, from, to });
    if (stats.aura) {
      battle.events.push({ type: "aura", at: from, radius: stats.range, kind: tower.kind });
      for (const enemy of [...battle.enemies]) {
        if (distanceTo(tower, enemy) <= stats.range) hurt(battle, enemy, damage, tower.kind, stats);
      }
    } else if (tower.kind === "coil") {
      const rate = 1 + Math.min(stats.rampMax ?? 0, (stats.ramp ?? 0) * tower.streak);
      hurt(battle, target, damage * rate, "coil", stats);
      battle.events.push({ type: "hit", at: to, kind: "coil" });
    } else if (tower.kind === "flamer") {
      for (const enemy of [...battle.enemies]) {
        if (!ENEMIES[enemy.kind].flying && distanceTo(target, enemy) <= (stats.splash ?? 0)) {
          hurt(battle, enemy, damage, "flamer", stats);
        }
      }
    } else if (tower.kind === "lance") {
      for (const enemy of enemiesOnLine(battle, from, to, stats.range)) {
        hurt(battle, enemy, damage, "lance", stats);
        battle.events.push({ type: "hit", at: { x: enemy.x, y: enemy.y }, kind: "lance" });
      }
    } else {
      const targets = [target];
      for (let i = 1; i < (stats.salvo ?? 1); i++) {
        // 別の敵がいなければ、はじめの敵に集める
        targets.push(findTarget(battle, tower, stats.range, targets) ?? target);
      }
      for (const aimed of targets) {
        battle.shots.push({
          ...from,
          kind: tower.kind,
          target: aimed,
          goal: { x: aimed.x, y: aimed.y },
          from,
          speed: SHOT_SPEED[tower.kind] * (tower.branch === "b" && tower.kind === "gun" ? 2 : 1),
          damage,
          stats,
        });
      }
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

export const skillCooldown = (battle: Battle, key: SkillKey) => SKILLS[key].cooldown * battle.bonus.cooldown;
export const canUseSkill = (battle: Battle, key: SkillKey) =>
  !battle.result && battle.stage.skills.includes(key) && battle.skills[key] <= 0 && battle.enemies.length > 0;

// 敵がいちばん固まっているところ。場所を選ばずに軌道砲撃を使うときに狙う
export function crowdedSpot(battle: Battle): Point | null {
  const seen = battle.enemies.filter(({ gone, under, distance }) => !gone && under <= 0 && distance > 0.6);
  const worth = (at: Enemy) =>
    seen
      .filter((enemy) => distanceTo(at, enemy) <= STRIKE_RADIUS)
      .reduce((sum, { kind }) => sum + Math.min(ENEMIES[kind].hp, STRIKE_DAMAGE), 0);
  let best: { at: Enemy; value: number } | null = null;
  for (const at of seen) {
    const value = worth(at);
    if (!best || value > best.value) best = { at, value };
  }
  return best && { x: best.at.x, y: best.at.y };
}

// 必殺技を使う。at は、軌道砲撃を落とす場所
export function fireSkill(
  battle: Battle,
  key: SkillKey,
  at: Point = { x: (COLS - 1) / 2, y: (ROWS - 1) / 2 },
): boolean {
  if (!canUseSkill(battle, key)) return false;
  battle.skills[key] = skillCooldown(battle, key);
  battle.events.push({ type: "skill", key, at, radius: STRIKE_RADIUS });
  if (key === "overdrive") {
    battle.overdrive = OVERDRIVE_TIME + battle.bonus.overdrive;
    return true;
  }
  for (const enemy of [...battle.enemies]) {
    const { boss } = ENEMIES[enemy.kind];
    if (key === "pulse") {
      enemy.shield = 0;
      enemy.shieldLeft = ENEMIES[enemy.kind].shield?.every ?? Infinity;
      if (enemy.under <= 0) enemy.stunLeft = (PULSE_TIME + battle.bonus.pulse) * (boss ? 0.5 : 1);
    } else if (enemy.under <= 0 && distanceTo(at, enemy) <= STRIKE_RADIUS) {
      enemy.shield = 0;
      enemy.shieldLeft = ENEMIES[enemy.kind].shield?.every ?? Infinity;
      enemy.flash = 0.2;
      wound(battle, enemy, STRIKE_DAMAGE * battle.bonus.strike * hpRate(battle));
    }
  }
  return true;
}

// 時間を dt 秒だけ進める。起きたことは battle.events にたまる
export function step(battle: Battle, dt: number) {
  if (battle.result) return;
  battle.time += dt;
  while (battle.spawns.length > 0 && battle.spawns[0].at <= battle.time) {
    const { kind, path } = battle.spawns.shift() as Spawn;
    spawn(battle, kind, path);
  }
  battle.overdrive = Math.max(0, battle.overdrive - dt);
  if (!battle.waiting) {
    for (const key of battle.stage.skills) battle.skills[key] = Math.max(0, battle.skills[key] - dt);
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
