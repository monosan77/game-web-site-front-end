// 色水わけの描画。壁と木の棚に、ガラスのビンを並べる。座標はゲームの論理座標（300×400）
import { applyShake, drawCanvasEffects, type CanvasEffects } from "@/app/play/[slug]/_games/canvasEffects";
import { FIELD_HEIGHT, FIELD_WIDTH, TIME_START, TIME_WARNING } from "@/app/play/[slug]/_games/colorSort/constants";
import { BOTTLE_HEIGHT, BOTTLE_WIDTH, UNIT, layoutBottles, shelvesOf } from "@/app/play/[slug]/_games/colorSort/layout";
import { isComplete, isStuck, type Bottle, type SortState } from "@/app/play/[slug]/_games/colorSort/logic";

const FONT = "Inter, system-ui, sans-serif";

// 色水の色と、色の見分けがつきにくい人のための印
export const LIQUIDS = [
  { color: "#ef4444", light: "#fca5a5", mark: "●" },
  { color: "#f97316", light: "#fdba74", mark: "▲" },
  { color: "#facc15", light: "#fef08a", mark: "■" },
  { color: "#22c55e", light: "#86efac", mark: "◆" },
  { color: "#06b6d4", light: "#67e8f9", mark: "★" },
  { color: "#3b82f6", light: "#93c5fd", mark: "♥" },
  { color: "#8b5cf6", light: "#c4b5fd", mark: "✚" },
  { color: "#ec4899", light: "#f9a8d4", mark: "☾" },
  { color: "#92400e", light: "#d6a77a", mark: "♣" },
];

// 選んだビンを持ち上げる高さ
const LIFT = 16;
// 注ぐときに、ビンを傾ける角度（ラジアン）
const POUR_TILT = 1.15;
// 注ぐ動きの区切り（0〜1 のうち、移動・注ぐ・もどる）
const MOVE_END = 0.28;
const POUR_END = 0.78;

// 描画用の、中身の層（fill は 0〜1 で、注いでいる途中の量）
type Layer = { color: number; fill: number };

function layersOf(bottle: Bottle): Layer[] {
  return bottle.map((color) => ({ color, fill: 1 }));
}

function ease(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

function clamp01(t: number): number {
  return Math.min(1, Math.max(0, t));
}

// ガラスのビンの形（中心が原点、底が y = h/2）
function bottlePath(ctx: CanvasRenderingContext2D, inset = 0) {
  const w = BOTTLE_WIDTH - inset * 2;
  const h = BOTTLE_HEIGHT - inset;
  const top = -BOTTLE_HEIGHT / 2 + inset;
  ctx.beginPath();
  ctx.roundRect(-w / 2, top, w, h - inset, [4, 4, w / 2, w / 2]);
}

function drawWall(ctx: CanvasRenderingContext2D) {
  const wall = ctx.createLinearGradient(0, 0, 0, FIELD_HEIGHT);
  wall.addColorStop(0, "#ecfeff");
  wall.addColorStop(1, "#cffafe");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  // タイルの目地
  ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let y = 50; y < FIELD_HEIGHT; y += 30) {
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD_WIDTH, y);
  }
  for (let row = 0; row * 30 + 50 < FIELD_HEIGHT; row++) {
    const y = 50 + row * 30;
    for (let x = row % 2 ? 0 : 20; x < FIELD_WIDTH; x += 40) {
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 30);
    }
  }
  ctx.stroke();
  // 窓から差しこむ光
  ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
  ctx.beginPath();
  ctx.moveTo(190, 0);
  ctx.lineTo(250, 0);
  ctx.lineTo(120, FIELD_HEIGHT);
  ctx.lineTo(40, FIELD_HEIGHT);
  ctx.closePath();
  ctx.fill();
}

function drawShelf(ctx: CanvasRenderingContext2D, y: number) {
  // 板の影
  ctx.fillStyle = "rgba(15, 23, 42, 0.12)";
  ctx.fillRect(6, y + 12, FIELD_WIDTH - 12, 8);
  // 板の上の面と、前の面
  ctx.fillStyle = "#d4a373";
  ctx.fillRect(4, y - 2, FIELD_WIDTH - 8, 5);
  const front = ctx.createLinearGradient(0, y + 3, 0, y + 14);
  front.addColorStop(0, "#b07a4a");
  front.addColorStop(1, "#8a5a33");
  ctx.fillStyle = front;
  ctx.fillRect(4, y + 3, FIELD_WIDTH - 8, 11);
  // 木目
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.beginPath();
  ctx.moveTo(14, y + 8);
  ctx.lineTo(120, y + 8);
  ctx.moveTo(150, y + 10);
  ctx.lineTo(280, y + 10);
  ctx.stroke();
  // 支え
  ctx.fillStyle = "#7c4a24";
  for (const x of [24, FIELD_WIDTH - 32]) {
    ctx.beginPath();
    ctx.moveTo(x, y + 14);
    ctx.lineTo(x + 8, y + 14);
    ctx.lineTo(x + 8, y + 22);
    ctx.closePath();
    ctx.fill();
  }
}

// 1本のビン（(cx, cy) がビンの中心、angle だけ傾ける）
function drawBottle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  angle: number,
  layers: Layer[],
  options: { selected: boolean; complete: boolean; clock: number; marks: boolean },
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  const half = BOTTLE_HEIGHT / 2;

  // 選んだビンの光
  if (options.selected) {
    ctx.save();
    ctx.shadowColor = "rgba(250, 204, 21, 0.95)";
    ctx.shadowBlur = 16;
    bottlePath(ctx);
    ctx.fillStyle = "rgba(254, 249, 195, 0.6)";
    ctx.fill();
    ctx.restore();
  }

  // ガラスの奥側
  bottlePath(ctx);
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
  ctx.fill();

  // 中身
  ctx.save();
  bottlePath(ctx, 3);
  ctx.clip();
  let y = half - 3;
  const innerWidth = BOTTLE_WIDTH - 6;
  layers.forEach((layer, i) => {
    if (layer.fill <= 0) return;
    const liquid = LIQUIDS[layer.color];
    const height = UNIT * layer.fill;
    // 底の丸みの分、一番下の層は少し下まで塗る
    const extra = i === 0 ? 4 : 0;
    ctx.fillStyle = liquid.color;
    ctx.fillRect(-innerWidth / 2, y - height, innerWidth, height + extra);
    const isTop = i === layers.length - 1 || layers.slice(i + 1).every((l) => l.fill <= 0);
    if (isTop) {
      // 水面
      ctx.fillStyle = liquid.light;
      ctx.beginPath();
      ctx.ellipse(0, y - height, innerWidth / 2, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (options.marks && layer.fill > 0.6) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
      ctx.font = `700 11px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(liquid.mark, 0, y - height / 2 + 1);
    }
    y -= height;
  });
  // 丸いガラスの陰
  const shade = ctx.createLinearGradient(-BOTTLE_WIDTH / 2, 0, BOTTLE_WIDTH / 2, 0);
  shade.addColorStop(0, "rgba(255, 255, 255, 0.28)");
  shade.addColorStop(0.35, "rgba(255, 255, 255, 0)");
  shade.addColorStop(0.75, "rgba(15, 23, 42, 0)");
  shade.addColorStop(1, "rgba(15, 23, 42, 0.22)");
  ctx.fillStyle = shade;
  ctx.fillRect(-BOTTLE_WIDTH / 2, -half, BOTTLE_WIDTH, BOTTLE_HEIGHT);
  ctx.restore();

  // ガラスのふち
  bottlePath(ctx);
  ctx.strokeStyle = options.selected ? "#facc15" : "rgba(255, 255, 255, 0.95)";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  bottlePath(ctx);
  ctx.strokeStyle = "rgba(100, 116, 139, 0.45)";
  ctx.lineWidth = 1;
  ctx.stroke();
  // 口のふち
  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  ctx.beginPath();
  ctx.roundRect(-BOTTLE_WIDTH / 2 - 3, -half - 3, BOTTLE_WIDTH + 6, 6, 3);
  ctx.fill();
  ctx.strokeStyle = "rgba(100, 116, 139, 0.45)";
  ctx.lineWidth = 1;
  ctx.stroke();
  // 光の筋
  ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-BOTTLE_WIDTH / 2 + 7, -half + 14);
  ctx.lineTo(-BOTTLE_WIDTH / 2 + 7, half - 22);
  ctx.stroke();

  // 1色そろったビンは、コルクでふたをして、きらきらさせる
  if (options.complete) {
    const cork = ctx.createLinearGradient(0, -half - 14, 0, -half + 4);
    cork.addColorStop(0, "#d6a56b");
    cork.addColorStop(1, "#a16a3a");
    ctx.fillStyle = cork;
    ctx.beginPath();
    ctx.roundRect(-BOTTLE_WIDTH / 2 + 5, -half - 14, BOTTLE_WIDTH - 10, 16, 4);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    ctx.fillRect(-BOTTLE_WIDTH / 2 + 8, -half - 11, 4, 10);
    for (let i = 0; i < 3; i++) {
      const phase = (options.clock * 1.4 + i / 3) % 1;
      const alpha = Math.sin(phase * Math.PI);
      const sx = ((i * 11) % 20) - 10;
      const sy = half - 20 - ((i * 37) % 70);
      drawSparkle(ctx, sx, sy, 2 + alpha * 3, `rgba(255, 255, 255, ${alpha * 0.9})`);
    }
  }
  ctx.restore();
}

function drawSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x, y, x + size, y);
  ctx.quadraticCurveTo(x, y, x, y + size);
  ctx.quadraticCurveTo(x, y, x - size, y);
  ctx.quadraticCurveTo(x, y, x, y - size);
  ctx.fill();
}

function drawBottles(ctx: CanvasRenderingContext2D, state: SortState, clock: number, keyboard: boolean) {
  const slots = layoutBottles(state.bottles.length);
  const pour = state.pour;
  // 色の印は常に出す（色の見分けがつきにくい人のため）
  const marks = true;
  // 注いでいる最中の、流れる途中の量（0〜1）
  const flow = pour ? ease(clamp01((pour.t - MOVE_END) / (POUR_END - MOVE_END))) : 0;
  const targetLength = pour ? state.bottles[pour.to].length : 0;

  // 棚の上の番号（キーボードで選ぶとき用）
  if (keyboard) {
    ctx.font = `700 10px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    slots.forEach((slot, i) => ctx.fillText(i === 9 ? "0" : i === 10 ? "-" : String(i + 1), slot.x, slot.bottom + 9));
  }

  let moving: (() => void) | null = null;
  state.bottles.forEach((bottle, i) => {
    const slot = slots[i];
    let layers = layersOf(bottle);
    let cx = slot.x;
    let cy = slot.bottom - BOTTLE_HEIGHT / 2;
    let angle = 0;
    if (pour && i === pour.to) {
      // 注がれる側: 入ってくる分を、流れた量だけ見せる
      layers = layers.slice(0, layers.length - pour.amount);
      if (flow > 0) layers.push({ color: pour.color, fill: pour.amount * flow });
    }
    if (pour && i === pour.from) {
      layers.push({ color: pour.color, fill: pour.amount * (1 - flow) });
      // 注がれる側の口の上まで動いて、傾ける
      const target = slots[pour.to];
      const direction = target.x < FIELD_WIDTH / 2 ? -1 : 1;
      const tilt = POUR_TILT * direction;
      const mouthX = target.x - direction * 6;
      const mouthY = target.bottom - BOTTLE_HEIGHT - 10;
      const poseX = mouthX - (BOTTLE_HEIGHT / 2) * Math.sin(tilt);
      const poseY = mouthY + (BOTTLE_HEIGHT / 2) * Math.cos(tilt);
      const go =
        pour.t < MOVE_END
          ? ease(pour.t / MOVE_END)
          : pour.t < POUR_END
            ? 1
            : 1 - ease((pour.t - POUR_END) / (1 - POUR_END));
      cx += (poseX - cx) * go;
      cy += (poseY - cy) * go;
      angle = tilt * go;
      // 注いでいる間は、口から水を流す
      const streaming = pour.t >= MOVE_END && pour.t < POUR_END;
      const pose = { cx, cy, angle };
      const drawn = layers;
      moving = () => {
        if (streaming) {
          const sx = pose.cx + (BOTTLE_HEIGHT / 2) * Math.sin(pose.angle);
          const sy = pose.cy - (BOTTLE_HEIGHT / 2) * Math.cos(pose.angle);
          const filled = targetLength - pour.amount + pour.amount * flow;
          const surface = target.bottom - 3 - filled * UNIT;
          ctx.strokeStyle = LIQUIDS[pour.color].color;
          ctx.lineWidth = 5;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(target.x, sy, target.x, surface);
          ctx.stroke();
        }
        drawBottle(ctx, pose.cx, pose.cy, pose.angle, drawn, { selected: false, complete: false, clock, marks });
      };
      return;
    }
    if (state.selected === i) cy -= LIFT;
    drawBottle(ctx, cx, cy, angle, layers, {
      selected: state.selected === i,
      complete: isComplete(bottle) && !(pour && i === pour.to && flow < 1),
      clock,
      marks,
    });
  });
  // 動いているビンは、ほかのビンより手前に描く
  (moving as (() => void) | null)?.();
}

function drawTimeBar(ctx: CanvasRenderingContext2D, state: SortState, clock: number) {
  const x = 46;
  const y = 14;
  const width = 200;
  const height = 14;
  // 時計のアイコン
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(28, y + height / 2, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#0e7490";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(28, y + height / 2);
  ctx.lineTo(28, y + 1);
  ctx.moveTo(28, y + height / 2);
  ctx.lineTo(33, y + height / 2 + 2);
  ctx.stroke();

  ctx.fillStyle = "rgba(14, 116, 144, 0.18)";
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, height / 2);
  ctx.fill();
  const max = Math.max(TIME_START, state.timeLeft);
  const ratio = state.timeLeft / max;
  const warning = state.timeLeft <= TIME_WARNING && state.phase === "playing";
  const blink = warning && Math.floor(clock * 4) % 2 === 0;
  const fill = ctx.createLinearGradient(x, 0, x + width, 0);
  if (warning) {
    fill.addColorStop(0, blink ? "#f87171" : "#ef4444");
    fill.addColorStop(1, blink ? "#fca5a5" : "#f87171");
  } else {
    fill.addColorStop(0, "#06b6d4");
    fill.addColorStop(1, "#22c55e");
  }
  if (ratio > 0) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(height, width * ratio), height, height / 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    ctx.beginPath();
    ctx.roundRect(x + 4, y + 2, Math.max(0, width * ratio - 8), 3, 1.5);
    ctx.fill();
  }
  ctx.fillStyle = warning ? "#dc2626" : "#0e7490";
  ctx.font = `800 14px ${FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`${Math.ceil(state.timeLeft)}秒`, x + width + 8, y + height / 2 + 1);
}

// ステージの始まりの表示。遊びながら見るので、ビンにかからない上のすき間に小さく出す
function drawStageLabel(ctx: CanvasRenderingContext2D, title: string, sub: string) {
  ctx.font = `800 15px ${FONT}`;
  const titleWidth = ctx.measureText(title).width;
  ctx.font = `600 11px ${FONT}`;
  const subWidth = ctx.measureText(sub).width;
  const width = titleWidth + subWidth + 40;
  const left = FIELD_WIDTH / 2 - width / 2;
  ctx.fillStyle = "rgba(14, 116, 144, 0.92)";
  ctx.beginPath();
  ctx.roundRect(left, 50, width, 30, 15);
  ctx.fill();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 15px ${FONT}`;
  ctx.fillText(title, left + 16, 66);
  ctx.fillStyle = "#cffafe";
  ctx.font = `600 11px ${FONT}`;
  ctx.fillText(sub, left + 24 + titleWidth, 66);
}

function drawBanner(ctx: CanvasRenderingContext2D, title: string, sub: string | null, scale: number, dark: boolean) {
  ctx.save();
  ctx.translate(FIELD_WIDTH / 2, 120);
  ctx.scale(scale, scale);
  ctx.fillStyle = dark ? "rgba(15, 23, 42, 0.82)" : "rgba(255, 255, 255, 0.94)";
  ctx.shadowColor = "rgba(15, 23, 42, 0.25)";
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.roundRect(-120, -32, 240, sub ? 70 : 56, 16);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = dark ? "#ffffff" : "#0e7490";
  ctx.font = `800 24px ${FONT}`;
  ctx.fillText(title, 0, sub ? -10 : -4);
  if (sub) {
    ctx.fillStyle = dark ? "#cbd5e1" : "#475569";
    ctx.font = `600 11px ${FONT}`;
    ctx.fillText(sub, 0, 18);
  }
  ctx.restore();
}

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  state: SortState,
  effects: CanvasEffects,
  options: { touch: boolean; clock: number; stageAge: number },
) {
  ctx.save();
  applyShake(ctx, effects);
  drawWall(ctx);
  for (const shelf of shelvesOf(state.bottles.length)) drawShelf(ctx, shelf);
  drawBottles(ctx, state, options.clock, !options.touch);
  drawTimeBar(ctx, state, options.clock);
  drawCanvasEffects(ctx, effects);
  ctx.restore();

  if (state.phase === "ready") {
    drawBanner(ctx, "色水わけ", options.touch ? "画面をタップしてスタート" : "クリックしてスタート", 1, false);
  } else if (state.phase === "clear") {
    const pop = Math.min(1, (1 - state.clearTimer) * 4 + 0.6);
    drawBanner(ctx, "CLEAR!", null, pop, false);
  } else if (state.phase === "over") {
    ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
    ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
    drawBanner(ctx, "TIME UP", `ステージ ${state.stage} まで進んだ`, 1, true);
  } else if (options.stageAge < 2) {
    // ステージが始まったときの表示
    const alpha = options.stageAge < 1.6 ? 1 : 1 - (options.stageAge - 1.6) / 0.4;
    ctx.globalAlpha = Math.max(0, alpha);
    drawStageLabel(ctx, `STAGE ${state.stage}`, `${state.colors}色をそろえよう`);
    ctx.globalAlpha = 1;
  } else if (!state.pour && isStuck(state.bottles)) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
    ctx.beginPath();
    ctx.roundRect(FIELD_WIDTH / 2 - 110, 50, 220, 26, 13);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 11px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("注げるビンがありません。1手もどそう", FIELD_WIDTH / 2, 63);
  }
}
