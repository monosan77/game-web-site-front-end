// スターシューターのゲームロジック（React 非依存。update は受け取った状態を書き換えず、新しい状態を返す）
import {
  BOSS_ENTRY_DELAY,
  BOSS_ENTRY_TIME,
  BULLET_RADIUS,
  CLEAR_INTERVAL,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  HOMING_TURN_RATE,
  INVINCIBLE_TIME,
  BARRIER_INVINCIBLE_TIME,
  BEAM_DPS,
  BEAM_MOVE_RATE,
  BEAM_WIDTH,
  ITEM_BONUS_POINTS,
  ITEM_PICK_RADIUS,
  ITEM_SPEED,
  KEYBOARD_SPEED,
  LARGE_BULLET_RADIUS,
  LIFE_BONUS_POINTS,
  LIVES,
  NO_MISS_POINTS,
  PLAYER_FOLLOW_SPEED,
  PLAYER_HITBOX,
  PLAYER_MARGIN,
  PLAYER_START_Y,
  PLAYER_TOP_RATIO,
  SMALL_BULLET_RADIUS,
  STAGE_CLEAR_POINTS,
} from "@/app/play/[slug]/_games/starShooter/constants";
import {
  bossTypeAt,
  createBossGroup,
  moveBossEnemy,
  shielded,
  type BossContext,
  type BossInfo,
  type Laser,
} from "@/app/play/[slug]/_games/starShooter/bosses";
import { ENEMY_TYPES, type EnemyKind } from "@/app/play/[slug]/_games/starShooter/enemies";
import { difficultyAt, stageAt, type Spawn, type StageDef } from "@/app/play/[slug]/_games/starShooter/stages";
import { isWeapon, rollItem, type ItemKind } from "@/app/play/[slug]/_games/starShooter/items";
import { aimed, angled, type EnemyBullet } from "@/app/play/[slug]/_games/starShooter/shots";
import { START_WEAPON, WEAPONS, type PlayerBullet, type WeaponId } from "@/app/play/[slug]/_games/starShooter/weapons";

export type { EnemyBullet } from "@/app/play/[slug]/_games/starShooter/shots";

export type Enemy = {
  // boss はボス本体、cannon は要塞の砲台
  kind: EnemyKind | "boss" | "cannon";
  x: number;
  y: number;
  // 揺れる・漂う動きの中心の横位置
  baseX: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  radius: number;
  // 出てきてからの秒数
  age: number;
  // 次に撃つまでの秒数
  fireTimer: number;
  // 連射の残りの弾数と、次の1発までの秒数
  burstLeft: number;
  burstTimer: number;
  // 進む向き（横から入る敵）・弾をばらまく向き（スプレイヤー）（ラジアン）
  angle: number;
  // 横から入る敵の曲がる向き（左から入ると +1、右からは -1）
  turn: number;
  // 止まる敵の止まる高さ
  stopY: number;
  carrier: boolean;
  // 弾が当たって白く光る残り時間（秒）
  flash: number;
  points: number;
  // ボスと部品だけが持つ状態（bosses.ts）
  boss?: BossInfo;
};

// 落ちてくるアイテム。種類は落としたときに決まる
export type Item = { x: number; y: number; kind: ItemKind };

// ready: 最初の操作の前 / stage: プレイ中 / clear: ボスを倒して次の面を待つ間 / over: ライフがなくなった
export type Phase = "ready" | "stage" | "clear" | "over";

export type ShooterState = {
  phase: Phase;
  stage: number;
  def: StageDef;
  // ステージが始まってからの秒数
  stageTime: number;
  // 次に出す雑魚（def.spawns の番号）
  spawnIndex: number;
  bossSpawned: boolean;
  player: { x: number; y: number };
  lives: number;
  // 無敵の残り時間（秒）
  invincible: number;
  weapon: WeaponId;
  // バリアを持っているか（次に当たったとき、1回だけ防ぐ）
  barrier: boolean;
  fireCooldown: number;
  // このステージでやられたか（ノーミスボーナスの判定）
  stageMissed: boolean;
  bullets: PlayerBullet[];
  enemyBullets: EnemyBullet[];
  enemies: Enemy[];
  items: Item[];
  // 母艦のレーザー
  lasers: Laser[];
  score: number;
  // 次のステージが始まるまでの秒数（clear のとき）
  clearTimer: number;
  // 弾を撃った回数（撃つ音を間引くため）
  shots: number;
};

// 自機の動かし方。キーボードの向き（dx, dy）があればそれを優先し、なければ target（論理座標）へ寄せる
export type Control = { target: { x: number; y: number } | null; dx: number; dy: number };

export type ShooterEvent =
  | { type: "shot"; count: number }
  | { type: "enemyHit"; x: number; y: number }
  | { type: "enemyDestroyed"; x: number; y: number; kind: EnemyKind; points: number }
  | { type: "itemPicked"; x: number; y: number; kind: ItemKind; changed: boolean; points: number }
  | { type: "playerHit"; x: number; y: number }
  | { type: "barrierBroken"; x: number; y: number }
  | { type: "bulletsCleared"; positions: { x: number; y: number }[] }
  | { type: "bossAppear" }
  | { type: "bossDestroyed"; x: number; y: number; points: number }
  // 双子機の1機目・要塞の砲台を倒した（ボス戦は続く）
  | { type: "bossPartDestroyed"; x: number; y: number; points: number }
  // ボスの体力が減って、攻撃が激しくなった
  | { type: "bossPhase"; x: number; y: number }
  // 母艦のレーザーが予告のあとに出た
  | { type: "laserFire"; x: number }
  | { type: "stageClear"; bonus: number; noMiss: boolean; recovered: boolean; lifeBonus: number }
  | { type: "stageStart"; stage: number }
  | { type: "gameOver"; x: number; y: number };

type Random = () => number;

const PLAYER_MIN_Y = FIELD_HEIGHT * PLAYER_TOP_RATIO;
// 画面の外に出た物を消すときの余白
const OFFSCREEN_MARGIN = 60;
// 止まる敵（ガンナー・スプレイヤー）の止まる高さ（画面の高さに対する割合）と、居座る時間（秒）
const DEFAULT_STOP_Y = 0.23;
const STAY_TIME = 6.5;
// ガンナーの連射の弾数と間隔（秒）
const BURST_COUNT = 5;
const BURST_GAP = 0.1;
// スプレイヤーが1回にばらまく弾の数と、1回ごとに回す角度（ラジアン）
const SPRAY_COUNT = 12;
// スウーパー・タンクが扇形に撃つときの、弾どうしの角度（ラジアン）
const SWOOP_SPREAD = 0.25;
const TANK_SPREAD = [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75];
const SPRAY_ROTATE = 0.3;
// 横から入る敵: 入ってくる高さ（既定）、曲がる速さ（ラジアン/秒）、撃つまでの秒数
const DEFAULT_SWOOP_Y = 0.15;
const SWOOP_TURN_RATE = 1.5;
const SWOOP_FIRE_AT = 0.8;
// 突っ込む敵が止まる高さと、止まっている時間（秒）
const DASHER_STOP_Y = 70;
const DASHER_WAIT = 0.7;
// 左右に揺れる敵の揺れ幅（px）
const WEAVE_WIDTH = 46;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function startStage(state: ShooterState, stage: number, random: Random): ShooterState {
  return {
    ...state,
    stage,
    def: stageAt(stage, random),
    stageTime: 0,
    spawnIndex: 0,
    bossSpawned: false,
    stageMissed: false,
  };
}

export function createInitialState(random: Random = Math.random): ShooterState {
  return {
    phase: "ready",
    stage: 1,
    def: stageAt(1, random),
    stageTime: 0,
    spawnIndex: 0,
    bossSpawned: false,
    player: { x: FIELD_WIDTH / 2, y: PLAYER_START_Y },
    lives: LIVES,
    invincible: 0,
    weapon: START_WEAPON,
    barrier: false,
    fireCooldown: 0,
    stageMissed: false,
    bullets: [],
    enemyBullets: [],
    enemies: [],
    items: [],
    lasers: [],
    score: 0,
    clearTimer: 0,
    shots: 0,
  };
}

// 最初の操作で始める
export function start(state: ShooterState): ShooterState {
  return state.phase === "ready" ? { ...state, phase: "stage" } : state;
}

function createEnemy(spawn: Spawn, stage: number): Enemy {
  const type = ENEMY_TYPES[spawn.kind];
  const hp = Math.max(1, Math.round(type.hp * difficultyAt(stage).hp));
  const swooping = spawn.kind === "swooper";
  const fromLeft = spawn.x < 0.5;
  const x = swooping ? (fromLeft ? -type.radius : FIELD_WIDTH + type.radius) : spawn.x * FIELD_WIDTH;
  return {
    kind: spawn.kind,
    x,
    y: swooping ? (spawn.y ?? DEFAULT_SWOOP_Y) * FIELD_HEIGHT : -type.radius,
    baseX: x,
    vx: 0,
    vy: 0,
    hp,
    maxHp: hp,
    radius: type.radius,
    age: 0,
    // 出てきてすぐには撃たない
    fireTimer: type.fireInterval * 0.6,
    // 横から入る敵は途中で1回撃つ（quiet なら撃たない）
    burstLeft: swooping && !spawn.quiet ? 1 : 0,
    burstTimer: 0,
    angle: swooping ? (fromLeft ? 0.15 : Math.PI - 0.15) : Math.PI / 2,
    turn: fromLeft ? 1 : -1,
    stopY: (spawn.y ?? DEFAULT_STOP_Y) * FIELD_HEIGHT,
    carrier: spawn.carrier ?? false,
    flash: 0,
    points: type.points,
  };
}

// ボス（と部品）が画面に入ってくる間は、弾が当たらない
export function bossEntering(enemy: Enemy): boolean {
  return (enemy.kind === "boss" || enemy.kind === "cannon") && enemy.age < BOSS_ENTRY_TIME;
}

// 止まる敵: 止まる高さまで降り、居座ったあと下へ去る。居座っている間 true
function hover(enemy: Enemy, speed: number, dt: number): boolean {
  if (enemy.age > STAY_TIME) {
    enemy.y += speed * 1.4 * dt;
    return false;
  }
  // 左右の揺れは降りてくる間から始める（止まった瞬間に揺れの途中の位置へ飛ばないように）
  enemy.x = enemy.baseX + Math.sin(enemy.age * 1.2) * 28;
  if (enemy.y < enemy.stopY) {
    enemy.y = Math.min(enemy.stopY, enemy.y + speed * dt);
    return false;
  }
  return true;
}

// 敵を1フレーム動かし、撃った弾を shots に足す。ボスと部品は bosses.ts で動かす
function moveEnemy(enemy: Enemy, dt: number, state: ShooterState, shots: EnemyBullet[], bossContext: BossContext) {
  enemy.age += dt;
  enemy.flash = Math.max(0, enemy.flash - dt);
  if (enemy.kind === "boss" || enemy.kind === "cannon") {
    moveBossEnemy(enemy, bossContext);
    return;
  }

  const diff = difficultyAt(state.stage);
  const player = state.player;
  const type = ENEMY_TYPES[enemy.kind];
  const speed = type.speed * diff.speed;
  const shotSpeed = diff.speed * state.def.bulletSpeed;
  const muzzle = { x: enemy.x, y: enemy.y + enemy.radius * 0.6 };
  // 画面の上のほうにいる間だけ撃つ（近づいてから撃たれると、よけられない）
  const canFire = enemy.y > 0 && enemy.y < FIELD_HEIGHT * 0.6;
  const ready = () => {
    enemy.fireTimer -= dt * diff.fire;
    if (enemy.fireTimer > 0) return false;
    enemy.fireTimer = type.fireInterval;
    return true;
  };

  switch (enemy.kind) {
    case "drone":
      enemy.y += speed * dt;
      break;
    case "weaver":
      enemy.y += speed * dt;
      enemy.x = enemy.baseX + Math.sin(enemy.age * 2.4) * WEAVE_WIDTH;
      if (canFire && ready()) shots.push(angled(muzzle, Math.PI / 2, 110 * shotSpeed, LARGE_BULLET_RADIUS));
      break;
    case "swooper": {
      // 画面の横から入って、下へ回り込むように曲がる
      const limit = enemy.turn > 0 ? Math.PI * 0.75 : Math.PI * 0.25;
      enemy.angle =
        enemy.turn > 0
          ? Math.min(limit, enemy.angle + SWOOP_TURN_RATE * dt)
          : Math.max(limit, enemy.angle - SWOOP_TURN_RATE * dt);
      enemy.vx = Math.cos(enemy.angle) * speed;
      enemy.vy = Math.sin(enemy.angle) * speed;
      enemy.x += enemy.vx * dt;
      enemy.y += enemy.vy * dt;
      if (enemy.burstLeft > 0 && enemy.age >= SWOOP_FIRE_AT && canFire) {
        enemy.burstLeft = 0;
        for (const offset of [-SWOOP_SPREAD, 0, SWOOP_SPREAD]) {
          shots.push(aimed(muzzle, player, 165 * shotSpeed, SMALL_BULLET_RADIUS, offset));
        }
      }
      break;
    }
    case "gunner":
      if (hover(enemy, speed, dt) && canFire && ready()) {
        enemy.burstLeft = BURST_COUNT;
        enemy.burstTimer = 0;
      }
      if (enemy.burstLeft > 0) {
        enemy.burstTimer -= dt;
        if (enemy.burstTimer <= 0) {
          enemy.burstLeft--;
          enemy.burstTimer = BURST_GAP;
          shots.push(aimed(muzzle, player, 175 * shotSpeed, SMALL_BULLET_RADIUS));
        }
      }
      break;
    case "sprayer":
      if (hover(enemy, speed, dt) && canFire && ready()) {
        enemy.angle += SPRAY_ROTATE;
        for (let i = 0; i < SPRAY_COUNT; i++) {
          shots.push(angled(enemy, enemy.angle + (i / SPRAY_COUNT) * Math.PI * 2, 95 * shotSpeed, SMALL_BULLET_RADIUS));
        }
      }
      break;
    case "tank":
      enemy.y += speed * dt;
      if (canFire && ready()) {
        for (const offset of TANK_SPREAD) {
          shots.push(angled(muzzle, Math.PI / 2 + offset, 115 * shotSpeed, LARGE_BULLET_RADIUS));
        }
      }
      break;
    case "dasher":
      if (enemy.age < DASHER_WAIT) {
        enemy.y = Math.min(DASHER_STOP_Y, enemy.y + 220 * dt);
      } else {
        if (enemy.vx === 0 && enemy.vy === 0) {
          // 止まったあと、その時点の自機の位置へ向きを決めて突っ込む
          const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
          enemy.vx = Math.cos(angle) * speed;
          enemy.vy = Math.sin(angle) * speed;
        }
        enemy.x += enemy.vx * dt;
        enemy.y += enemy.vy * dt;
      }
      break;
  }
}

// ホーミング弾の向きを、いちばん近い敵へ少しずつ変える
function steer(bullet: PlayerBullet, enemies: Enemy[], dt: number) {
  let nearest: Enemy | null = null;
  let best = Infinity;
  for (const enemy of enemies) {
    if (bossEntering(enemy) || enemy.y < 0) continue;
    const distance = (enemy.x - bullet.x) ** 2 + (enemy.y - bullet.y) ** 2;
    if (distance < best) {
      best = distance;
      nearest = enemy;
    }
  }
  if (!nearest) return;
  const speed = Math.hypot(bullet.vx, bullet.vy);
  const current = Math.atan2(bullet.vy, bullet.vx);
  let delta = Math.atan2(nearest.y - bullet.y, nearest.x - bullet.x) - current;
  delta = Math.atan2(Math.sin(delta), Math.cos(delta));
  const angle = current + clamp(delta, -HOMING_TURN_RATE * dt, HOMING_TURN_RATE * dt);
  bullet.vx = Math.cos(angle) * speed;
  bullet.vy = Math.sin(angle) * speed;
}

function onScreen(item: { x: number; y: number }): boolean {
  return (
    item.x > -OFFSCREEN_MARGIN &&
    item.x < FIELD_WIDTH + OFFSCREEN_MARGIN &&
    item.y > -OFFSCREEN_MARGIN * 2 &&
    item.y < FIELD_HEIGHT + OFFSCREEN_MARGIN
  );
}

function hits(a: { x: number; y: number }, b: { x: number; y: number }, distance: number): boolean {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy < distance * distance;
}

// ビームが敵に触れているか（自機より上で、横の距離がビームの半分の太さ＋敵の半径より近い）
export function inBeam(player: { x: number; y: number }, enemy: Enemy): boolean {
  return enemy.y < player.y && Math.abs(enemy.x - player.x) < BEAM_WIDTH / 2 + enemy.radius;
}

// 自機が動ける範囲に収めた位置
export function clampToPlayerArea(point: { x: number; y: number }): { x: number; y: number } {
  return {
    x: clamp(point.x, PLAYER_MARGIN, FIELD_WIDTH - PLAYER_MARGIN),
    y: clamp(point.y, PLAYER_MIN_Y, FIELD_HEIGHT - PLAYER_MARGIN),
  };
}

function movePlayer(state: ShooterState, control: Control, dt: number) {
  const player = state.player;
  // ビームを出している間は遅くなる
  const rate = WEAPONS[state.weapon].beam ? BEAM_MOVE_RATE : 1;
  if (control.dx !== 0 || control.dy !== 0) {
    const length = Math.hypot(control.dx, control.dy);
    player.x += (control.dx / length) * KEYBOARD_SPEED * rate * dt;
    player.y += (control.dy / length) * KEYBOARD_SPEED * rate * dt;
  } else if (control.target) {
    const dx = control.target.x - player.x;
    const dy = control.target.y - player.y;
    const distance = Math.hypot(dx, dy);
    const step = PLAYER_FOLLOW_SPEED * rate * dt;
    if (distance <= step) {
      player.x = control.target.x;
      player.y = control.target.y;
    } else {
      player.x += (dx / distance) * step;
      player.y += (dy / distance) * step;
    }
  }
  state.player = clampToPlayerArea(player);
}

// 時間を dt（秒）進める
export function update(
  previous: ShooterState,
  dt: number,
  control: Control,
  random: Random = Math.random,
): { state: ShooterState; events: ShooterEvent[] } {
  const events: ShooterEvent[] = [];
  if (previous.phase === "ready" || previous.phase === "over") {
    return { state: previous, events };
  }
  // 配列と中の物は作り直してから書き換える（受け取った状態は変えない）
  let state: ShooterState = {
    ...previous,
    player: { ...previous.player },
    bullets: previous.bullets.map((b) => ({ ...b })),
    enemyBullets: previous.enemyBullets.map((b) => ({ ...b })),
    enemies: previous.enemies.map((e) => ({ ...e, boss: e.boss && { ...e.boss } })),
    items: previous.items.map((i) => ({ ...i })),
    lasers: previous.lasers.map((l) => ({ ...l })),
  };

  state.stageTime += dt;
  state.invincible = Math.max(0, state.invincible - dt);
  movePlayer(state, control, dt);

  // 自機の弾（自動で撃つ）。ビームは弾を撃たない
  const weapon = WEAPONS[state.weapon];
  state.fireCooldown -= dt;
  while (!weapon.beam && state.fireCooldown <= 0) {
    state.fireCooldown += weapon.interval;
    state.bullets.push(...weapon.fire(state.player.x, state.player.y));
    state.shots++;
    events.push({ type: "shot", count: state.shots });
  }

  // 雑魚とボスを出す
  if (state.phase === "stage") {
    const spawns = state.def.spawns;
    while (state.spawnIndex < spawns.length && spawns[state.spawnIndex].at <= state.stageTime) {
      state.enemies.push(createEnemy(spawns[state.spawnIndex], state.stage));
      state.spawnIndex++;
    }
    if (!state.bossSpawned && state.stageTime >= state.def.duration + BOSS_ENTRY_DELAY) {
      state.bossSpawned = true;
      const hp = state.def.bossHp * difficultyAt(state.stage).hp;
      state.enemies.push(...createBossGroup(bossTypeAt(state.stage), hp));
      events.push({ type: "bossAppear" });
    }
  }

  // 動かす
  const fired: EnemyBullet[] = [];
  const diff = difficultyAt(state.stage);
  const bossContext: BossContext = {
    state,
    dt,
    shotSpeed: diff.speed * state.def.bulletSpeed,
    fireRate: diff.fire,
    shots: fired,
    spawns: [],
    lasers: [],
    events,
  };
  for (const enemy of state.enemies) moveEnemy(enemy, dt, state, fired, bossContext);
  if (state.phase === "stage") {
    state.enemyBullets.push(...fired);
    state.lasers.push(...bossContext.lasers);
    // 母艦が出した雑魚
    for (const { kind, x, y } of bossContext.spawns) {
      const spawned = createEnemy({ at: 0, kind, x: x / FIELD_WIDTH }, state.stage);
      spawned.y = y;
      state.enemies.push(spawned);
    }
  }
  // レーザー: 予告が終わったら当たる時間に入り、それも終わったら消す
  for (const laser of state.lasers) {
    if (laser.warn > 0) {
      laser.warn -= dt;
      if (laser.warn <= 0) events.push({ type: "laserFire", x: laser.x });
    } else {
      laser.active -= dt;
    }
  }
  state.lasers = state.lasers.filter((laser) => laser.warn > 0 || laser.active > 0);
  for (const bullet of state.bullets) {
    if (bullet.homing) steer(bullet, state.enemies, dt);
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.ttl -= dt;
  }
  state.bullets = state.bullets.filter((bullet) => bullet.ttl > 0);
  for (const bullet of state.enemyBullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
  }
  for (const item of state.items) item.y += ITEM_SPEED * dt;

  // 自機の弾が敵に当たる（バリアのある要塞の本体には、当たっても効かない）
  const destroyed = new Set<Enemy>();
  state.bullets = state.bullets.filter((bullet) => {
    for (const enemy of state.enemies) {
      if (destroyed.has(enemy) || bossEntering(enemy) || !hits(bullet, enemy, enemy.radius + BULLET_RADIUS)) continue;
      if (shielded(enemy, state.enemies)) {
        events.push({ type: "enemyHit", x: bullet.x, y: bullet.y });
        return false;
      }
      enemy.hp -= bullet.damage;
      enemy.flash = 0.06;
      if (enemy.hp <= 0) {
        destroyed.add(enemy);
      } else {
        events.push({ type: "enemyHit", x: bullet.x, y: bullet.y });
      }
      return false;
    }
    return true;
  });

  // ビーム: 自機より上で、ビームに触れている敵すべてに、時間に応じたダメージ
  if (weapon.beam && state.phase !== "over") {
    for (const enemy of state.enemies) {
      if (destroyed.has(enemy) || bossEntering(enemy) || shielded(enemy, state.enemies) || !inBeam(state.player, enemy))
        continue;
      enemy.hp -= BEAM_DPS * dt;
      if (enemy.hp <= 0) {
        destroyed.add(enemy);
      } else if (enemy.flash <= 0) {
        // 当たり続けている間、光と火花をときどき出す
        enemy.flash = 0.08;
        events.push({ type: "enemyHit", x: enemy.x, y: enemy.y + enemy.radius * 0.5 });
      }
    }
  }

  for (const enemy of destroyed) {
    if (enemy.kind === "boss" || enemy.kind === "cannon") {
      state.score += enemy.points;
      // 双子機の1機目・要塞の砲台なら、ボス戦は続く
      const bossLeft = state.enemies.some((other) => other.kind === "boss" && other !== enemy && !destroyed.has(other));
      if (enemy.kind === "cannon" || bossLeft) {
        events.push({ type: "bossPartDestroyed", x: enemy.x, y: enemy.y, points: enemy.points });
        continue;
      }
      // 最後のボスを倒したら、残りの敵と弾も消してステージクリア
      events.push({ type: "bossDestroyed", x: enemy.x, y: enemy.y, points: enemy.points });
      for (const other of state.enemies) {
        if (other !== enemy && !destroyed.has(other) && other.kind !== "boss" && other.kind !== "cannon") {
          events.push({ type: "enemyDestroyed", x: other.x, y: other.y, kind: other.kind, points: 0 });
        }
      }
      events.push({ type: "bulletsCleared", positions: state.enemyBullets.map(({ x, y }) => ({ x, y })) });
      state.enemies = [];
      state.enemyBullets = [];
      state.lasers = [];
      const noMiss = !state.stageMissed;
      // ライフを1回復する。満タンならボーナス点
      const recovered = state.lives < LIVES;
      if (recovered) state.lives++;
      const lifeBonus = recovered ? 0 : LIFE_BONUS_POINTS;
      const bonus = STAGE_CLEAR_POINTS + (noMiss ? NO_MISS_POINTS : 0) + lifeBonus;
      state.score += bonus;
      events.push({ type: "stageClear", bonus, noMiss, recovered, lifeBonus });
      state.phase = "clear";
      state.clearTimer = CLEAR_INTERVAL;
      break;
    }
    state.score += enemy.points;
    events.push({ type: "enemyDestroyed", x: enemy.x, y: enemy.y, kind: enemy.kind, points: enemy.points });
    if (enemy.carrier) {
      state.items.push({ x: enemy.x, y: enemy.y, kind: rollItem(random) });
    }
  }
  state.enemies = state.enemies.filter((enemy) => !destroyed.has(enemy) && onScreen(enemy));
  state.bullets = state.bullets.filter(onScreen);
  state.enemyBullets = state.enemyBullets.filter(onScreen);

  // アイテムを取る。武器なら持ち替え、バリアなら張る。今と同じ武器・バリアを持っているときはボーナス点
  state.items = state.items.filter((item) => {
    if (!hits(item, state.player, ITEM_PICK_RADIUS)) return item.y < FIELD_HEIGHT + OFFSCREEN_MARGIN;
    const changed = isWeapon(item.kind) ? item.kind !== state.weapon : !state.barrier;
    if (isWeapon(item.kind)) {
      state.weapon = item.kind;
    } else {
      state.barrier = true;
    }
    const points = changed ? 0 : ITEM_BONUS_POINTS;
    state.score += points;
    events.push({ type: "itemPicked", x: item.x, y: item.y, kind: item.kind, changed, points });
    return false;
  });

  // 自機がやられる（敵の弾か、敵の体に当たった）
  if (state.phase === "stage" && state.invincible <= 0) {
    const hitByBullet = state.enemyBullets.some((b) => hits(b, state.player, b.r + PLAYER_HITBOX));
    const hitByBody = state.enemies.some(
      (e) => !bossEntering(e) && hits(e, state.player, e.radius * 0.8 + PLAYER_HITBOX),
    );
    const hitByLaser = state.lasers.some(
      (l) => l.warn <= 0 && l.active > 0 && Math.abs(l.x - state.player.x) < l.width / 2 + PLAYER_HITBOX,
    );
    const hit = hitByBullet || hitByBody || hitByLaser;
    if (hit && state.barrier) {
      // バリアが1回だけ防ぐ（ライフは減らず、ノーミスのまま）
      state.barrier = false;
      state.invincible = BARRIER_INVINCIBLE_TIME;
      events.push({ type: "barrierBroken", x: state.player.x, y: state.player.y });
      events.push({ type: "bulletsCleared", positions: state.enemyBullets.map(({ x, y }) => ({ x, y })) });
      state.enemyBullets = [];
    } else if (hit) {
      state.lives--;
      state.stageMissed = true;
      events.push({ type: "playerHit", x: state.player.x, y: state.player.y });
      // 立て直せるよう、画面の敵の弾を消す
      events.push({ type: "bulletsCleared", positions: state.enemyBullets.map(({ x, y }) => ({ x, y })) });
      state.enemyBullets = [];
      if (state.lives <= 0) {
        state.phase = "over";
        events.push({ type: "gameOver", x: state.player.x, y: state.player.y });
      } else {
        state.invincible = INVINCIBLE_TIME;
      }
    }
  }

  // 次のステージへ
  if (state.phase === "clear") {
    state.clearTimer -= dt;
    if (state.clearTimer <= 0) {
      state = { ...startStage(state, state.stage + 1, random), phase: "stage" };
      events.push({ type: "stageStart", stage: state.stage });
    }
  }

  return { state, events };
}

export function boss(state: ShooterState): Enemy | undefined {
  return state.enemies.find((enemy) => enemy.kind === "boss");
}

// ボスと部品をまとめた体力（画面上の体力のバー用）
export function bossHealth(state: ShooterState): { hp: number; maxHp: number } | null {
  const parts = state.enemies.filter((enemy) => enemy.kind === "boss" || enemy.kind === "cannon");
  if (parts.length === 0) return null;
  return {
    hp: parts.reduce((sum, part) => sum + Math.max(0, part.hp), 0),
    maxHp: parts.reduce((sum, part) => sum + part.maxHp, 0),
  };
}
