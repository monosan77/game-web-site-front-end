// ボス5種類。各面の最後に出てきて、体力が 2/3・1/3 を切るたびに攻撃が激しくなる（段階 0 → 1 → 2）。
// エンドレスでは順番に繰り返す
import {
  BOSS_ENTRY_TIME,
  BOSS_POINTS,
  BOSS_Y,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  LARGE_BULLET_RADIUS,
  SMALL_BULLET_RADIUS,
} from "@/app/play/[slug]/_games/starShooter/constants";
import type { EnemyKind } from "@/app/play/[slug]/_games/starShooter/enemies";
import type { Enemy, ShooterEvent, ShooterState } from "@/app/play/[slug]/_games/starShooter/logic";
import { aimed, angled, fan, ring, type EnemyBullet } from "@/app/play/[slug]/_games/starShooter/shots";

export type BossType = "spinner" | "twins" | "mother" | "rammer" | "fortress";

// ボスだけが持つ状態
export type BossInfo = {
  type: BossType;
  // 双子機の左右（-1 / 1）
  side: number;
  // 突進機の動き（0: 漂う / 1: ねらう / 2: 突進 / 3: 戻る）と、その経過時間（秒）
  mode: number;
  modeTime: number;
  // 突進機のねらった位置
  tx: number;
  ty: number;
  // 要塞の砲台の、本体からの位置
  offsetX: number;
  offsetY: number;
  // 今の段階（0〜2）
  phase: number;
  // 2つ目の攻撃の、次に撃つまでの秒数
  timer2: number;
  // 撃った回数（左右を交互にするなど）
  count: number;
};

// 母艦のレーザー。warn の間は予告の線、そのあと active の間だけ当たる
export type Laser = { x: number; top: number; width: number; warn: number; active: number };

export const BOSS_ORDER: BossType[] = ["spinner", "twins", "mother", "rammer", "fortress"];

export const BOSS_NAMES: Record<BossType, string> = {
  spinner: "回転砲台",
  twins: "双子機",
  mother: "母艦",
  rammer: "突進機",
  fortress: "要塞",
};

export const BOSS_COLORS: Record<BossType, { body: string; core: string }> = {
  spinner: { body: "#e11d48", core: "#fda4af" },
  twins: { body: "#8b5cf6", core: "#22d3ee" },
  mother: { body: "#d97706", core: "#fde68a" },
  rammer: { body: "#dc2626", core: "#fef08a" },
  fortress: { body: "#475569", core: "#f43f5e" },
};

// 要塞の砲台の位置（本体からのずれ）
const FORTRESS_CANNONS: [number, number][] = [
  [-118, 18],
  [118, 18],
  [-60, 62],
  [60, 62],
];
// 双子機の、中心からの横の距離（揺れの中心）
const TWIN_DISTANCE = 70;
// 体力の配分（ボスの体力に対する割合）
const TWIN_HP = 0.55;
const FORTRESS_CORE_HP = 0.6;
const FORTRESS_CANNON_HP = 0.12;
const CANNON_POINTS = 500;
// 母艦のレーザー: 予告の時間・当たる時間（秒）と太さ（px）
const LASER_WARN = 0.9;
const LASER_ACTIVE = 0.6;
const LASER_WIDTH = 28;
// 突進機: 突進の速さ・戻る速さ（px/s）、ねらう時間（秒）
const RAM_SPEED = 520;
const RETURN_SPEED = 260;
const AIM_TIME = 0.6;

export function bossTypeAt(stage: number): BossType {
  return BOSS_ORDER[(stage - 1) % BOSS_ORDER.length];
}

function info(type: BossType, extra: Partial<BossInfo> = {}): BossInfo {
  return {
    type,
    side: 0,
    mode: 0,
    modeTime: 0,
    tx: 0,
    ty: 0,
    offsetX: 0,
    offsetY: 0,
    phase: 0,
    timer2: 0,
    count: 0,
    ...extra,
  };
}

function bossEnemy(
  kind: "boss" | "cannon",
  x: number,
  radius: number,
  hp: number,
  points: number,
  boss: BossInfo,
): Enemy {
  const rounded = Math.max(1, Math.round(hp));
  return {
    kind,
    x,
    y: -radius - 20,
    baseX: x,
    vx: 0,
    vy: 0,
    hp: rounded,
    maxHp: rounded,
    radius,
    age: 0,
    fireTimer: 1,
    burstLeft: 0,
    burstTimer: 0,
    angle: 0,
    turn: 1,
    stopY: BOSS_Y,
    carrier: false,
    flash: 0,
    points,
    boss,
  };
}

// ボス（と、その部品）を作る。hp はボス全体の体力
export function createBossGroup(type: BossType, hp: number): Enemy[] {
  const center = FIELD_WIDTH / 2;
  switch (type) {
    case "spinner":
      return [bossEnemy("boss", center, 40, hp, BOSS_POINTS, info(type))];
    case "twins":
      return [-1, 1].map((side) =>
        // 入ってくる位置を、戦いが始まったときの位置（moveTwin の t = 0）に合わせる
        bossEnemy(
          "boss",
          center + side * TWIN_DISTANCE,
          26,
          hp * TWIN_HP,
          BOSS_POINTS / 2,
          info(type, { side, timer2: side > 0 ? 0.5 : 0 }),
        ),
      );
    case "mother":
      return [bossEnemy("boss", center, 46, hp, BOSS_POINTS, info(type, { modeTime: 2 }))];
    case "rammer":
      return [bossEnemy("boss", center, 34, hp, BOSS_POINTS, info(type))];
    case "fortress":
      return [
        bossEnemy("boss", center, 40, hp * FORTRESS_CORE_HP, BOSS_POINTS, info(type)),
        ...FORTRESS_CANNONS.map(([offsetX, offsetY], i) =>
          bossEnemy(
            "cannon",
            center + offsetX,
            16,
            hp * FORTRESS_CANNON_HP,
            CANNON_POINTS,
            info(type, { offsetX, offsetY, count: i }),
          ),
        ),
      ];
  }
}

export function phaseOf(enemy: Enemy): number {
  const ratio = enemy.hp / enemy.maxHp;
  return ratio > 2 / 3 ? 0 : ratio > 1 / 3 ? 1 : 2;
}

// 要塞の本体は、砲台が残っている間はバリアで弾が効かない
export function shielded(enemy: Enemy, enemies: Enemy[]): boolean {
  return enemy.kind === "boss" && enemy.boss?.type === "fortress" && enemies.some((other) => other.kind === "cannon");
}

export type BossContext = {
  state: ShooterState;
  dt: number;
  // 敵の弾の速さ・撃つ頻度の倍率
  shotSpeed: number;
  fireRate: number;
  shots: EnemyBullet[];
  // 母艦が出す雑魚（x, y は位置）
  spawns: { kind: EnemyKind; x: number; y: number }[];
  lasers: Laser[];
  events: ShooterEvent[];
};

// 次に撃つ時間になったか。なったら間隔を足して true
function due(boss: BossInfo, enemy: Enemy, key: "fire" | "timer2", interval: number, ctx: BossContext): boolean {
  if (key === "fire") {
    enemy.fireTimer -= ctx.dt * ctx.fireRate;
    if (enemy.fireTimer > 0) return false;
    enemy.fireTimer += interval;
  } else {
    boss.timer2 -= ctx.dt * ctx.fireRate;
    if (boss.timer2 > 0) return false;
    boss.timer2 += interval;
  }
  return true;
}

function moveToward(enemy: Enemy, x: number, y: number, speed: number, dt: number): boolean {
  const dx = x - enemy.x;
  const dy = y - enemy.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= speed * dt) {
    enemy.x = x;
    enemy.y = y;
    return true;
  }
  enemy.x += (dx / distance) * speed * dt;
  enemy.y += (dy / distance) * speed * dt;
  return false;
}

// ボスと部品を1フレーム動かす（age は呼び出し側で進めてある）
export function moveBossEnemy(enemy: Enemy, ctx: BossContext) {
  const boss = enemy.boss!;
  // 要塞の砲台は本体についていく
  if (enemy.kind === "cannon") {
    const core = ctx.state.enemies.find((other) => other.kind === "boss" && other.boss?.type === "fortress");
    if (core) {
      enemy.x = core.x + boss.offsetX;
      enemy.y = core.y + boss.offsetY;
    }
    if (enemy.age >= BOSS_ENTRY_TIME) fireCannon(enemy, boss, ctx);
    return;
  }

  if (enemy.age < BOSS_ENTRY_TIME) {
    // 上から入ってきて、ゆっくり止まる
    const t = enemy.age / BOSS_ENTRY_TIME;
    const startY = -enemy.radius - 20;
    enemy.y = startY + (BOSS_Y - startY) * (1 - (1 - t) ** 3);
    return;
  }

  // 段階の切り替わり（双子機は相方がいなくなると最後の段階になる）
  const partnerAlive =
    boss.type !== "twins" ||
    ctx.state.enemies.some((other) => other !== enemy && other.boss?.type === "twins" && other.kind === "boss");
  const phase = partnerAlive ? phaseOf(enemy) : 2;
  if (phase !== boss.phase) {
    boss.phase = phase;
    enemy.flash = 0.25;
    ctx.events.push({ type: "bossPhase", x: enemy.x, y: enemy.y });
  }

  const t = enemy.age - BOSS_ENTRY_TIME;
  switch (boss.type) {
    case "spinner":
      moveSpinner(enemy, boss, t, ctx);
      break;
    case "twins":
      moveTwin(enemy, boss, t, ctx);
      break;
    case "mother":
      moveMother(enemy, boss, t, ctx);
      break;
    case "rammer":
      moveRammer(enemy, boss, t, ctx);
      break;
    case "fortress":
      moveFortress(enemy, boss, t, ctx);
      break;
  }
}

// 回転砲台: 回りながら渦巻き状に撃つ。段階が進むと渦が増え、逆回りの渦や輪が混ざる
function moveSpinner(enemy: Enemy, boss: BossInfo, t: number, ctx: BossContext) {
  enemy.x = FIELD_WIDTH / 2 + Math.sin(t * 0.5) * 60;
  enemy.y = BOSS_Y;
  enemy.angle = t * 2.4;
  const s = ctx.shotSpeed;
  const muzzle = { x: enemy.x, y: enemy.y };
  if (boss.phase === 0) {
    if (due(boss, enemy, "fire", 0.12, ctx)) ctx.shots.push(...ring(muzzle, 2, t * 2.2, 110 * s, SMALL_BULLET_RADIUS));
  } else if (boss.phase === 1) {
    if (due(boss, enemy, "fire", 0.1, ctx)) ctx.shots.push(...ring(muzzle, 3, t * 2.6, 115 * s, SMALL_BULLET_RADIUS));
    if (due(boss, enemy, "timer2", 2, ctx))
      ctx.shots.push(...fan(muzzle, ctx.state.player, 5, 0.2, 150 * s, SMALL_BULLET_RADIUS));
  } else {
    if (due(boss, enemy, "fire", 0.11, ctx)) {
      ctx.shots.push(
        ...ring(muzzle, 2, t * 2.8, 115 * s, SMALL_BULLET_RADIUS),
        ...ring(muzzle, 2, -t * 2.8, 115 * s, SMALL_BULLET_RADIUS),
      );
    }
    if (due(boss, enemy, "timer2", 1.6, ctx)) ctx.shots.push(...ring(muzzle, 14, t, 85 * s, LARGE_BULLET_RADIUS));
  }
}

// 双子機: 左右の2機が狙い撃ちし、反対側へ流れる弾を出す
function moveTwin(enemy: Enemy, boss: BossInfo, t: number, ctx: BossContext) {
  const side = boss.side;
  enemy.x = FIELD_WIDTH / 2 + side * (TWIN_DISTANCE + Math.sin(t * 0.9) * 40);
  enemy.y = BOSS_Y + Math.sin(t * 1.8 + (side > 0 ? Math.PI : 0)) * 20;
  const s = ctx.shotSpeed;
  const muzzle = { x: enemy.x, y: enemy.y + 10 };
  // 反対側の下へ流れる弾（少し揺らす）
  const cross = () => angled(muzzle, Math.PI / 2 - side * 0.55 + Math.sin(t * 3) * 0.15, 135 * s, SMALL_BULLET_RADIUS);
  if (boss.phase === 0) {
    if (due(boss, enemy, "fire", 1.1, ctx))
      ctx.shots.push(...fan(muzzle, ctx.state.player, 3, 0.18, 150 * s, SMALL_BULLET_RADIUS));
  } else if (boss.phase === 1) {
    if (due(boss, enemy, "fire", 1.0, ctx))
      ctx.shots.push(...fan(muzzle, ctx.state.player, 3, 0.18, 155 * s, SMALL_BULLET_RADIUS));
    if (due(boss, enemy, "timer2", 0.24, ctx)) ctx.shots.push(cross());
  } else {
    if (due(boss, enemy, "fire", 0.85, ctx)) ctx.shots.push(...ring(muzzle, 10, t, 100 * s, LARGE_BULLET_RADIUS));
    if (due(boss, enemy, "timer2", 0.18, ctx)) ctx.shots.push(cross());
  }
}

// 母艦: 雑魚を出しながら撃つ。段階 1 から予告線のあとに太いレーザー（段階 2 は2本）
function moveMother(enemy: Enemy, boss: BossInfo, t: number, ctx: BossContext) {
  enemy.x = FIELD_WIDTH / 2 + Math.sin(t * 0.4) * 70;
  enemy.y = BOSS_Y - 6;
  const s = ctx.shotSpeed;
  const muzzle = { x: enemy.x, y: enemy.y + 20 };
  const player = ctx.state.player;
  if (due(boss, enemy, "fire", boss.phase === 0 ? 1.1 : 0.9, ctx)) {
    ctx.shots.push(...fan(muzzle, player, boss.phase === 0 ? 5 : 7, 0.18, 145 * s, SMALL_BULLET_RADIUS));
  }
  if (due(boss, enemy, "timer2", boss.phase === 2 ? 2.4 : 3.2, ctx)) {
    const xs = boss.phase === 2 ? [-60, 0, 60] : [-45, 45];
    for (const dx of xs) ctx.spawns.push({ kind: "drone", x: enemy.x + dx, y: enemy.y + 30 });
  }
  if (boss.phase >= 1) {
    boss.modeTime -= ctx.dt * ctx.fireRate;
    if (boss.modeTime <= 0) {
      boss.modeTime = boss.phase === 2 ? 3 : 3.6;
      boss.count++;
      const top = enemy.y + enemy.radius * 0.6;
      ctx.lasers.push({ x: player.x, top, width: LASER_WIDTH, warn: LASER_WARN, active: LASER_ACTIVE });
      if (boss.phase === 2) {
        // レーザーと一緒に、大きな弾の輪を撃つ
        ctx.shots.push(...ring(muzzle, 12, boss.count * 0.4, 85 * s, LARGE_BULLET_RADIUS));
        // 2本目は、左右に交互にずらす
        const offset = boss.count % 2 === 0 ? 90 : -90;
        const x = Math.min(FIELD_WIDTH - 20, Math.max(20, player.x + offset));
        ctx.lasers.push({ x, top, width: LASER_WIDTH, warn: LASER_WARN, active: LASER_ACTIVE });
      }
    }
  }
}

// 突進機: 漂いながら撃ち、ねらいを付けて（線を見せて）自機の位置へ突進する。通ったあとに弾を残す
function moveRammer(enemy: Enemy, boss: BossInfo, t: number, ctx: BossContext) {
  const s = ctx.shotSpeed;
  const player = ctx.state.player;
  boss.modeTime += ctx.dt;
  const homeX = FIELD_WIDTH / 2 + Math.sin(t * 0.8) * 90;
  switch (boss.mode) {
    case 0: {
      // 漂う
      moveToward(enemy, homeX, BOSS_Y, RETURN_SPEED, ctx.dt);
      if (due(boss, enemy, "fire", 0.55, ctx)) {
        ctx.shots.push(
          ...fan({ x: enemy.x, y: enemy.y + 16 }, player, boss.phase === 0 ? 3 : 5, 0.22, 150 * s, SMALL_BULLET_RADIUS),
        );
      }
      const hoverTime = [1.9, 1.5, 1.1][boss.phase];
      if (boss.modeTime >= hoverTime) {
        boss.mode = 1;
        boss.modeTime = 0;
      }
      break;
    }
    case 1:
      // ねらう（この間に、ねらった場所へ線を出す）
      boss.tx = player.x;
      boss.ty = Math.min(FIELD_HEIGHT - 70, Math.max(170, player.y - 20));
      if (boss.modeTime >= AIM_TIME) {
        boss.mode = 2;
        boss.modeTime = 0;
      }
      break;
    case 2: {
      // 突進。通ったあとに、左右へゆっくり広がる弾を残す
      const arrived = moveToward(enemy, boss.tx, boss.ty, RAM_SPEED * Math.min(s, 1.3), ctx.dt);
      if (due(boss, enemy, "timer2", boss.phase === 0 ? 0.09 : 0.06, ctx)) {
        for (const dir of [-1, 1]) ctx.shots.push(angled(enemy, Math.PI / 2 + dir * 1.35, 55 * s, SMALL_BULLET_RADIUS));
      }
      if (arrived) {
        if (boss.phase === 2) ctx.shots.push(...ring(enemy, 16, t, 110 * s, SMALL_BULLET_RADIUS));
        boss.mode = 3;
        boss.modeTime = 0;
      }
      break;
    }
    default:
      // 上へ戻る
      if (moveToward(enemy, homeX, BOSS_Y, RETURN_SPEED, ctx.dt)) {
        boss.mode = 0;
        boss.modeTime = 0;
      }
  }
}

// 要塞: 砲台が残っている間、本体はバリアで守られ、ゆっくり大きな弾を撃つ。砲台を全部壊すと、本体が渦巻きと扇形で撃つ
function moveFortress(enemy: Enemy, boss: BossInfo, t: number, ctx: BossContext) {
  enemy.x = FIELD_WIDTH / 2 + Math.sin(t * 0.3) * 30;
  enemy.y = BOSS_Y - 10;
  const s = ctx.shotSpeed;
  const muzzle = { x: enemy.x, y: enemy.y + 16 };
  if (shielded(enemy, ctx.state.enemies)) {
    if (due(boss, enemy, "fire", 2.2, ctx))
      ctx.shots.push(aimed(muzzle, ctx.state.player, 110 * s, LARGE_BULLET_RADIUS));
    return;
  }
  if (boss.phase < 2) {
    if (due(boss, enemy, "fire", 0.1, ctx)) ctx.shots.push(...ring(muzzle, 3, t * 2.4, 115 * s, SMALL_BULLET_RADIUS));
    if (due(boss, enemy, "timer2", 1.5, ctx))
      ctx.shots.push(...fan(muzzle, ctx.state.player, 5, 0.2, 155 * s, SMALL_BULLET_RADIUS));
  } else {
    if (due(boss, enemy, "fire", 0.09, ctx)) ctx.shots.push(...ring(muzzle, 4, t * 2.8, 120 * s, SMALL_BULLET_RADIUS));
    if (due(boss, enemy, "timer2", 1.2, ctx)) ctx.shots.push(...ring(muzzle, 16, -t, 90 * s, LARGE_BULLET_RADIUS));
  }
}

// 要塞の砲台: 外側は自機をねらって3方向、内側は輪の形に撃つ
function fireCannon(enemy: Enemy, boss: BossInfo, ctx: BossContext) {
  const s = ctx.shotSpeed;
  const outer = boss.count < 2;
  if (!due(boss, enemy, "fire", outer ? 1.3 : 1.6, ctx)) return;
  const muzzle = { x: enemy.x, y: enemy.y + 8 };
  if (outer) {
    ctx.shots.push(...fan(muzzle, ctx.state.player, 3, 0.2, 150 * s, SMALL_BULLET_RADIUS));
  } else {
    ctx.shots.push(...ring(muzzle, 8, enemy.age, 95 * s, SMALL_BULLET_RADIUS));
  }
}
