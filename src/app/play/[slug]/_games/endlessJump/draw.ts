// エンドレスジャンプの Canvas 描画（React 非依存）
import {
  AREAS,
  COIN_POINTS,
  COLORS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  PLAYER_SCREEN_X,
  PLAYER_SIZE,
  TILE,
} from "@/app/play/[slug]/_games/endlessJump/constants";
import {
  areaOf,
  columnAt,
  distanceOf,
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
};

export function createEffects(): Effects {
  return { particles: [], popups: [], shake: 0, stretch: 1, previousArea: 0, areaAge: AREA_FADE, time: 0 };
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
  const channel = (shift: number) =>
    Math.round(((pa >> shift) & 255) * (1 - t) + ((pb >> shift) & 255) * t);
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}

function palette(effects: Effects, area: number) {
  const current = areaColors(area);
  const t = Math.min(1, effects.areaAge / AREA_FADE);
  if (t >= 1) return current;
  const previous = areaColors(effects.previousArea);
  return {
    name: current.name,
    skyTop: mix(previous.skyTop, current.skyTop, t),
    skyBottom: mix(previous.skyBottom, current.skyBottom, t),
    hill: mix(previous.hill, current.hill, t),
    ground: mix(previous.ground, current.ground, t),
    grass: mix(previous.grass, current.grass, t),
  };
}

// 遠くの丘（カメラよりゆっくり動かして奥行きを出す）
function drawHills(ctx: CanvasRenderingContext2D, cameraX: number, color: string) {
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.moveTo(0, FIELD_HEIGHT);
  for (let x = 0; x <= FIELD_WIDTH; x += 10) {
    const wx = x + cameraX * 0.3;
    const h = 150 + Math.sin(wx / 140) * 40 + Math.sin(wx / 57) * 15;
    ctx.lineTo(x, FIELD_HEIGHT - h);
  }
  ctx.lineTo(FIELD_WIDTH, FIELD_HEIGHT);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawCoin(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
  // くるくる回って見えるよう、横幅を変える
  const w = 9 * Math.abs(Math.cos(time * 4 + x * 0.01)) + 2;
  ctx.fillStyle = COLORS.coin;
  ctx.strokeStyle = COLORS.coinEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, w, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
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
  drawHills(ctx, cameraX, colors.hill);

  const firstCol = Math.floor(cameraX / TILE) - 1;
  const lastCol = Math.ceil((cameraX + FIELD_WIDTH) / TILE) + 1;
  for (let col = firstCol; col <= lastCol; col++) {
    const column = columnAt(state, col);
    const x = col * TILE - cameraX;
    if (column.ground > 0) {
      const top = column.ground * TILE;
      ctx.fillStyle = colors.ground;
      ctx.fillRect(x, sy(top), TILE + 0.5, top);
      ctx.fillStyle = colors.grass;
      ctx.fillRect(x, sy(top), TILE + 0.5, 8);
    }
    for (const row of column.platforms) {
      const top = (row + 1) * TILE;
      ctx.fillStyle = COLORS.platform;
      ctx.strokeStyle = COLORS.platformEdge;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x + 1, sy(top), TILE - 2, 12, 4);
      ctx.fill();
      ctx.stroke();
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
