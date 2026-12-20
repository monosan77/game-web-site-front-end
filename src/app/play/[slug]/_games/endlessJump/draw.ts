// エンドレスジャンプの Canvas 描画（React 非依存）
import {
  AREAS,
  COIN_POINTS,
  COLORS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  MAX_SPEED,
  PLAYER_SCREEN_X,
  PLAYER_SIZE,
  SPEED_LINE_FROM,
  TILE,
  TRAIL_COUNT,
  TRAIL_INTERVAL,
  type SkyDecoration,
} from "@/app/play/[slug]/_games/endlessJump/constants";
import {
  areaOf,
  columnAt,
  distanceOf,
  speedAt,
  type Bird,
  type RunnerEvent,
  type RunnerState,
} from "@/app/play/[slug]/_games/endlessJump/logic";

const FONT = "Inter, system-ui, sans-serif";
const PARTICLE_LIFETIME = 0.5;
const POPUP_LIFETIME = 0.7;
const SHAKE_DURATION = 0.3;
const SHAKE_STRENGTH = 6;
// エリアが変わるときに色を混ぜる時間（秒）
const AREA_FADE = 1.5;

// ルールに関係しない見た目だけの状態（土ぼこり・得点表示・揺れ・キャラの伸び縮み）
export type Effects = {
  particles: { x: number; y: number; vx: number; vy: number; size: number; color: string; age: number }[];
  popups: { x: number; y: number; text: string; age: number }[];
  shake: number;
  // キャラの伸び縮み（1 が元の形。1 より大きいと縦に伸びる）
  stretch: number;
  // 背景の色の切り替え（前のエリアと、切り替わってからの時間）
  previousArea: number;
  areaAge: number;
  time: number;
  // 空中のキャラの残像（ワールド座標の x と足元の y）と、次に記録するまでの時間
  trail: { x: number; y: number }[];
  trailClock: number;
};

export function createEffects(): Effects {
  return {
    particles: [],
    popups: [],
    shake: 0,
    stretch: 1,
    previousArea: 0,
    areaAge: AREA_FADE,
    time: 0,
    trail: [],
    trailClock: 0,
  };
}

// 空中にいる間だけ、キャラの位置を少しずつ記録して残像にする
export function recordTrail(effects: Effects, state: RunnerState, dt: number) {
  if (state.grounded || state.over) {
    effects.trail = [];
    return;
  }
  effects.trailClock -= dt;
  if (effects.trailClock <= 0) {
    effects.trailClock = TRAIL_INTERVAL;
    effects.trail = [...effects.trail, { x: state.x, y: state.y }].slice(-TRAIL_COUNT);
  }
}

// 位置ごとに決まった 0〜1 の値（雲・星・地面の石などを、毎フレーム同じ場所に描くため）
function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function dust(effects: Effects, x: number, y: number, count: number, spread: number) {
  for (let i = 0; i < count; i++) {
    effects.particles.push({
      x: x + (Math.random() - 0.5) * PLAYER_SIZE,
      y,
      vx: (Math.random() - 0.7) * spread,
      vy: Math.random() * spread * 0.6,
      size: 3 + Math.random() * 3,
      color: COLORS.dust,
      age: 0,
    });
  }
}

export function addEffects(effects: Effects, events: RunnerEvent[], state: RunnerState) {
  for (const event of events) {
    if (event.type === "jump") {
      effects.stretch = event.double ? 1.25 : 1.35;
      if (!event.double) dust(effects, state.x, state.y, 5, 120);
    } else if (event.type === "land") {
      effects.stretch = Math.max(0.65, 1 - event.impact / 2400);
      dust(effects, state.x, state.y, Math.min(10, Math.round(event.impact / 120)), 160);
    } else if (event.type === "coin") {
      effects.popups.push({ x: event.x, y: event.y, text: `+${COIN_POINTS}`, age: 0 });
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI * 2 * i) / 6;
        effects.particles.push({
          x: event.x,
          y: event.y,
          vx: Math.cos(angle) * 140,
          vy: Math.sin(angle) * 140,
          size: 4,
          color: COLORS.coin,
          age: 0,
        });
      }
    } else if (event.type === "area") {
      effects.previousArea = event.area - 1;
      effects.areaAge = 0;
    } else if (event.type === "miss") {
      effects.shake = SHAKE_DURATION;
      for (let i = 0; i < 16; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 120 + Math.random() * 220;
        effects.particles.push({
          x: state.x,
          y: state.y + PLAYER_SIZE / 2,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed + 120,
          size: 4 + Math.random() * 4,
          color: COLORS.player,
          age: 0,
        });
      }
    }
  }
}

export function updateEffects(effects: Effects, dt: number) {
  effects.time += dt;
  for (const p of effects.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy -= 900 * dt;
    p.age += dt;
  }
  effects.particles = effects.particles.filter((p) => p.age < PARTICLE_LIFETIME);
  effects.popups = effects.popups.map((p) => ({ ...p, age: p.age + dt })).filter((p) => p.age < POPUP_LIFETIME);
  effects.shake = Math.max(0, effects.shake - dt);
  // 伸び縮みを元の形に戻していく
  effects.stretch += (1 - effects.stretch) * Math.min(1, dt * 12);
  effects.areaAge += dt;
}

function areaColors(index: number) {
  return AREAS[index % AREAS.length];
}

// 2色を t（0〜1）で混ぜる（#rrggbb のみ）
function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const channel = (shift: number) => Math.round(((pa >> shift) & 255) * (1 - t) + ((pb >> shift) & 255) * t);
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}

function palette(effects: Effects, area: number) {
  const current = areaColors(area);
  const t = Math.min(1, effects.areaAge / AREA_FADE);
  if (t >= 1) return { ...current, previousDecoration: current.decoration, fade: 1 };
  const previous = areaColors(effects.previousArea);
  return {
    name: current.name,
    decoration: current.decoration,
    previousDecoration: previous.decoration,
    fade: t,
    skyTop: mix(previous.skyTop, current.skyTop, t),
    skyBottom: mix(previous.skyBottom, current.skyBottom, t),
    hill: mix(previous.hill, current.hill, t),
    ground: mix(previous.ground, current.ground, t),
    grass: mix(previous.grass, current.grass, t),
  };
}

// 丘（カメラよりゆっくり動かして奥行きを出す）。遠い丘は高く薄く、近い丘は低く濃く、2層に重ねる
function drawHills(ctx: CanvasRenderingContext2D, cameraX: number, color: string) {
  const layers = [
    { speed: 0.15, base: 190, wave: 50, alpha: 0.35 },
    { speed: 0.35, base: 130, wave: 30, alpha: 0.75 },
  ];
  ctx.fillStyle = color;
  for (const layer of layers) {
    ctx.globalAlpha = layer.alpha;
    ctx.beginPath();
    ctx.moveTo(0, FIELD_HEIGHT);
    for (let x = 0; x <= FIELD_WIDTH; x += 10) {
      const wx = x + cameraX * layer.speed;
      const h = layer.base + Math.sin(wx / 140) * layer.wave + Math.sin(wx / 57) * (layer.wave * 0.35);
      ctx.lineTo(x, FIELD_HEIGHT - h);
    }
    ctx.lineTo(FIELD_WIDTH, FIELD_HEIGHT);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// 流れる雲（夜と火山では薄くする）
function drawClouds(ctx: CanvasRenderingContext2D, cameraX: number, alpha: number) {
  const spacing = 230;
  const offset = (cameraX * 0.1) % spacing;
  const first = Math.floor((cameraX * 0.1) / spacing);
  ctx.fillStyle = "#ffffff";
  for (let i = -1; i <= Math.ceil(FIELD_WIDTH / spacing) + 1; i++) {
    const seed = first + i;
    const x = i * spacing - offset + hash(seed) * 80;
    const y = 40 + hash(seed + 0.5) * 90;
    const size = 0.7 + hash(seed + 0.25) * 0.6;
    ctx.globalAlpha = alpha * (0.6 + hash(seed + 0.75) * 0.4);
    ctx.beginPath();
    ctx.ellipse(x, y, 34 * size, 13 * size, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 20 * size, y + 4 * size, 20 * size, 10 * size, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 18 * size, y - 6 * size, 22 * size, 13 * size, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// 空の飾り（太陽・夕日・月と星・雪・火の粉）。alpha はエリアが変わるときに混ぜるための濃さ
function drawSkyDecoration(
  ctx: CanvasRenderingContext2D,
  decoration: SkyDecoration,
  alpha: number,
  cameraX: number,
  time: number,
) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (decoration === "sun" || decoration === "sunset") {
    const sunset = decoration === "sunset";
    const x = sunset ? 430 : 490;
    const y = sunset ? 250 : 75;
    const r = sunset ? 58 : 30;
    const glow = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 2.4);
    glow.addColorStop(0, sunset ? "rgba(254, 215, 170, 0.8)" : "rgba(254, 249, 195, 0.9)");
    glow.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - r * 2.5, y - r * 2.5, r * 5, r * 5);
    ctx.fillStyle = sunset ? "#fb7185" : "#fde047";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  } else if (decoration === "night") {
    for (let i = 0; i < 36; i++) {
      const x = (((hash(i) * FIELD_WIDTH - cameraX * 0.03) % FIELD_WIDTH) + FIELD_WIDTH) % FIELD_WIDTH;
      const y = hash(i + 0.3) * 220;
      ctx.globalAlpha = alpha * (0.5 + 0.5 * Math.sin(time * 3 + i));
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#fef9c3";
    ctx.beginPath();
    ctx.arc(480, 70, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(30, 27, 75, 0.95)";
    ctx.beginPath();
    ctx.arc(491, 63, 19, 0, Math.PI * 2);
    ctx.fill();
  } else if (decoration === "snow" || decoration === "ember") {
    const snow = decoration === "snow";
    for (let i = 0; i < 40; i++) {
      const fall = (hash(i) * 420 + time * (snow ? 45 : 70) * (0.6 + hash(i + 0.4))) % 420;
      const y = snow ? fall - 10 : FIELD_HEIGHT + 10 - fall;
      const drift = Math.sin(time * 1.5 + i) * 12;
      const x = (((hash(i + 0.7) * FIELD_WIDTH - cameraX * 0.5 + drift) % FIELD_WIDTH) + FIELD_WIDTH) % FIELD_WIDTH;
      ctx.fillStyle = snow ? "#ffffff" : i % 3 === 0 ? "#fde047" : "#fb923c";
      ctx.globalAlpha = alpha * (snow ? 0.85 : 0.5 + 0.5 * (fall / 420));
      ctx.beginPath();
      ctx.arc(x, y, snow ? 1.5 + hash(i + 0.2) * 2 : 1.5 + hash(i + 0.2) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// 速くなったら、画面を右から左へ流れる風の線を出す
function drawSpeedLines(ctx: CanvasRenderingContext2D, speed: number, time: number) {
  const strength = (speed - SPEED_LINE_FROM) / (MAX_SPEED - SPEED_LINE_FROM);
  if (strength <= 0) return;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  for (let i = 0; i < 8; i++) {
    const length = 40 + hash(i + 0.6) * 50;
    const x = FIELD_WIDTH + 60 - ((time * speed * 1.6 + hash(i) * 900) % (FIELD_WIDTH + 200));
    const y = 30 + hash(i + 0.9) * 280;
    ctx.globalAlpha = Math.min(1, strength) * 0.35;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + length, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.lineCap = "butt";
}

function drawCoin(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
  // くるくる回って見えるよう、横幅を変える
  const w = 9 * Math.abs(Math.cos(time * 4 + x * 0.01)) + 2;
  ctx.save();
  ctx.shadowColor = "rgba(250, 204, 21, 0.8)";
  ctx.shadowBlur = 10;
  ctx.fillStyle = COLORS.coin;
  ctx.strokeStyle = COLORS.coinEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, w, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = COLORS.coinEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  // 内側の輪と、光の反射
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.5, w - 3.5), 6.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.beginPath();
  ctx.ellipse(x - w * 0.35, y - 4, Math.max(0.5, w * 0.22), 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

// 左を向いて飛ぶ鳥。羽を上下にばたつかせる
function drawBird(ctx: CanvasRenderingContext2D, x: number, y: number, bird: Bird, time: number) {
  const flap = Math.sin(time * 18 + bird.meetX) * 9;
  ctx.fillStyle = bird.kind === "wave" ? COLORS.birdWave : COLORS.bird;
  ctx.beginPath();
  ctx.ellipse(x, y, 15, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // くちばし
  ctx.fillStyle = COLORS.beak;
  ctx.beginPath();
  ctx.moveTo(x - 14, y - 3);
  ctx.lineTo(x - 23, y + 1);
  ctx.lineTo(x - 14, y + 4);
  ctx.closePath();
  ctx.fill();
  // 羽
  ctx.fillStyle = COLORS.birdWing;
  ctx.beginPath();
  ctx.moveTo(x - 2, y - 2);
  ctx.lineTo(x + 10, y - 4 - flap);
  ctx.lineTo(x + 12, y + 1);
  ctx.closePath();
  ctx.fill();
  // 目
  ctx.fillStyle = COLORS.eye;
  ctx.beginPath();
  ctx.arc(x - 7, y - 3, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.pupil;
  ctx.beginPath();
  ctx.arc(x - 8, y - 3, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

// 画面の外にいる鳥の予告（右端に、鳥の高さで「！」を出す）
function drawWarning(ctx: CanvasRenderingContext2D, y: number, time: number) {
  const x = FIELD_WIDTH - 18;
  ctx.globalAlpha = 0.75 + Math.sin(time * 20) * 0.25;
  ctx.fillStyle = COLORS.warning;
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.eye;
  ctx.font = `900 16px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("!", x, y + 1);
  ctx.globalAlpha = 1;
}

function drawPlayer(ctx: CanvasRenderingContext2D, x: number, y: number, effects: Effects, state: RunnerState) {
  const h = PLAYER_SIZE * effects.stretch;
  const w = PLAYER_SIZE / Math.sqrt(effects.stretch);
  ctx.save();
  ctx.translate(x, y);
  // 上昇中は少し前に傾け、落下中は後ろに傾ける
  if (!state.grounded) ctx.rotate(Math.max(-0.3, Math.min(0.3, -state.vy / 2500)));
  ctx.fillStyle = state.over ? COLORS.spikeDark : COLORS.player;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h, w, h, 9);
  ctx.fill();
  // 体のつや
  ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 4, -h + 4, w * 0.35, h * 0.45, 6);
  ctx.fill();
  ctx.fillStyle = COLORS.playerDark;
  ctx.fillRect(-w / 2 + 4, -5, w - 8, 3);
  // 目
  ctx.fillStyle = COLORS.eye;
  ctx.beginPath();
  ctx.arc(w / 2 - 9, -h + 11, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.pupil;
  ctx.beginPath();
  ctx.arc(w / 2 - 7.5, -h + 11 - Math.max(-2, Math.min(2, state.vy / 300)), 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawFrame(ctx: CanvasRenderingContext2D, width: number, state: RunnerState, effects: Effects) {
  const scale = width / FIELD_WIDTH;
  const cameraX = state.x - PLAYER_SCREEN_X;
  const colors = palette(effects, areaOf(distanceOf(state)));
  // 論理座標の y（上向き）を画面の y（下向き）にする
  const sy = (y: number) => FIELD_HEIGHT - y;

  ctx.save();
  ctx.scale(scale, scale);
  if (effects.shake > 0) {
    const strength = SHAKE_STRENGTH * (effects.shake / SHAKE_DURATION);
    ctx.translate((Math.random() - 0.5) * strength * 2, (Math.random() - 0.5) * strength * 2);
  }

  const sky = ctx.createLinearGradient(0, 0, 0, FIELD_HEIGHT);
  sky.addColorStop(0, colors.skyTop);
  sky.addColorStop(1, colors.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, FIELD_WIDTH + 40, FIELD_HEIGHT + 40);
  const night = colors.decoration === "night" || colors.decoration === "ember";
  drawSkyDecoration(ctx, colors.previousDecoration, 1 - colors.fade, cameraX, effects.time);
  drawSkyDecoration(ctx, colors.decoration, colors.fade, cameraX, effects.time);
  drawClouds(ctx, cameraX, night ? 0.18 : 0.75);
  drawHills(ctx, cameraX, colors.hill);
  drawSpeedLines(ctx, speedAt(distanceOf(state)), effects.time);

  const firstCol = Math.floor(cameraX / TILE) - 1;
  const lastCol = Math.ceil((cameraX + FIELD_WIDTH) / TILE) + 1;
  for (let col = firstCol; col <= lastCol; col++) {
    const column = columnAt(state, col);
    const x = col * TILE - cameraX;
    if (column.ground > 0) {
      const top = column.ground * TILE;
      ctx.fillStyle = colors.ground;
      ctx.fillRect(x, sy(top), TILE + 0.5, top);
      // 土の中の石と、深いところほど暗くする影
      ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
      for (let k = 0; k < 2; k++) {
        const rx = x + 4 + hash(col * 2 + k) * (TILE - 14);
        const ry = sy(top) + 16 + hash(col * 2 + k + 0.5) * Math.max(0, top - 30);
        ctx.beginPath();
        ctx.roundRect(rx, ry, 8 + hash(col + k) * 6, 5, 2.5);
        ctx.fill();
      }
      const shade = ctx.createLinearGradient(0, sy(top), 0, FIELD_HEIGHT);
      shade.addColorStop(0, "rgba(0, 0, 0, 0)");
      shade.addColorStop(1, "rgba(0, 0, 0, 0.25)");
      ctx.fillStyle = shade;
      ctx.fillRect(x, sy(top), TILE + 0.5, top);
      // 草（ふちの明るい線と、ところどころ生えた葉）
      ctx.fillStyle = colors.grass;
      ctx.fillRect(x, sy(top), TILE + 0.5, 8);
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        const gx = x + 4 + hash(col + k * 0.33) * (TILE - 8);
        ctx.moveTo(gx - 3, sy(top));
        ctx.lineTo(gx, sy(top) - 4 - hash(col + k) * 4);
        ctx.lineTo(gx + 3, sy(top));
      }
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
      ctx.fillRect(x, sy(top), TILE + 0.5, 2);
    }
    for (const row of column.platforms) {
      const top = (row + 1) * TILE;
      // 足場の影
      ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
      ctx.beginPath();
      ctx.roundRect(x + 3, sy(top) + 6, TILE - 4, 10, 4);
      ctx.fill();
      ctx.fillStyle = COLORS.platform;
      ctx.strokeStyle = COLORS.platformEdge;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x + 1, sy(top), TILE - 2, 12, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(148, 163, 184, 0.35)";
      ctx.fillRect(x + 4, sy(top) + 7, TILE - 8, 2);
    }
    for (const row of column.spikes) {
      const bottom = sy(row * TILE);
      ctx.fillStyle = COLORS.spike;
      ctx.strokeStyle = COLORS.spikeDark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 6, bottom);
      ctx.lineTo(x + TILE / 2, bottom - 26);
      ctx.lineTo(x + TILE - 6, bottom);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 金属の光（左の面）
      ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + 10, bottom - 3);
      ctx.lineTo(x + TILE / 2 - 1, bottom - 22);
      ctx.stroke();
    }
    for (const row of column.coins) {
      if (state.takenCoins.has(`${col}:${row}`)) continue;
      drawCoin(ctx, x + TILE / 2, sy(row * TILE + TILE / 2), effects.time);
    }
  }

  for (const bird of state.birds) {
    const x = bird.x - cameraX;
    if (x > FIELD_WIDTH + 20) {
      drawWarning(ctx, sy(bird.y), effects.time);
    } else {
      drawBird(ctx, x, sy(bird.y), bird, effects.time);
    }
  }

  for (const p of effects.particles) {
    ctx.globalAlpha = 1 - p.age / PARTICLE_LIFETIME;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - cameraX - p.size / 2, sy(p.y) - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;

  // 空中の残像（古いものほど薄い）
  effects.trail.forEach((point, i) => {
    const x = PLAYER_SCREEN_X - (state.x - point.x);
    ctx.globalAlpha = ((i + 1) / (effects.trail.length + 1)) * 0.3;
    ctx.fillStyle = COLORS.player;
    ctx.beginPath();
    ctx.roundRect(x - PLAYER_SIZE / 2, sy(point.y) - PLAYER_SIZE, PLAYER_SIZE, PLAYER_SIZE, 9);
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  // ミスしたらキャラは消して、破片だけ見せる
  if (!state.over || state.cause === "wall") {
    drawPlayer(ctx, PLAYER_SCREEN_X, sy(state.y), effects, state);
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 16px ${FONT}`;
  for (const popup of effects.popups) {
    const t = popup.age / POPUP_LIFETIME;
    ctx.globalAlpha = 1 - t;
    const px = popup.x - cameraX;
    const py = sy(popup.y) - 16 - t * 24;
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.popupStroke;
    ctx.strokeText(popup.text, px, py);
    ctx.fillStyle = COLORS.popup;
    ctx.fillText(popup.text, px, py);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
