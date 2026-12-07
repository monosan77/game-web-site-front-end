// CPU（上側）のマレットの動かし方（React 非依存）
import {
  FIELD_HEIGHT,
  FIELD_WIDTH,
  GOAL_WIDTH,
  MALLET_RADIUS,
  PUCK_RADIUS,
} from "@/app/play/[slug]/_games/airHockey/constants";
import type { HockeyState, Vec } from "@/app/play/[slug]/_games/airHockey/logic";
import type { Opponent } from "@/app/play/[slug]/_games/airHockey/opponents";

export type AiMemory = {
  // 今の狙い（論理座標）と、次に狙いを決め直すまでの時間（秒）
  target: Vec;
  timer: number;
};

export function createAiMemory(): AiMemory {
  return { target: { x: FIELD_WIDTH / 2, y: 60 }, timer: 0 };
}

const HALF = FIELD_HEIGHT / 2;
const REACH = PUCK_RADIUS + MALLET_RADIUS;
// 守るときの位置（自分のゴールの少し前）
const DEFENSE_Y = MALLET_RADIUS + 22;
// これより遅いパックは「止まっている」とみなし、打たない相手でも押し出しに行く（自分の陣地で止まったままにならないように）
const SLOW_PUCK = 140;
// ゴールの真ん中から、狙いをずらす幅
const AIM_OFFSET = GOAL_WIDTH * 0.32;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

// パックがまっすぐ進んで（左右の壁では跳ね返って）y = lineY に来たときの x
export function predictX(puck: { x: number; y: number; vx: number; vy: number }, lineY: number): number | null {
  if (puck.vy === 0 || (lineY - puck.y) / puck.vy < 0) return null;
  const t = (lineY - puck.y) / puck.vy;
  const min = PUCK_RADIUS;
  const width = FIELD_WIDTH - PUCK_RADIUS * 2;
  // 壁での跳ね返りを、幅 2 倍の周期で折り返して求める
  let x = (puck.x + puck.vx * t - min) % (width * 2);
  if (x < 0) x += width * 2;
  return min + (x > width ? width * 2 - x : x);
}

// 打つ先（相手のゴールのどこか）
function aimPoint(state: HockeyState, opp: Opponent, random: () => number): Vec {
  const center = FIELD_WIDTH / 2;
  if (!opp.aim) return { x: center, y: FIELD_HEIGHT };
  // 相手のマレットのいない側を狙う
  const x = state.player.x < center ? center + AIM_OFFSET : center - AIM_OFFSET;
  // ときどき壁に当てて角度をつける（壁の向こうに映したゴールを狙う）
  if (random() < 0.35) {
    const left = state.puck.x < center;
    return { x: left ? -x : FIELD_WIDTH * 2 - x, y: FIELD_HEIGHT };
  }
  return { x, y: FIELD_HEIGHT };
}

function decide(state: HockeyState, opp: Opponent, random: () => number): Vec {
  const { puck, cpu } = state;
  const speed = Math.hypot(puck.vx, puck.vy);
  const inMyHalf = puck.y < HALF;
  const goalMin = (FIELD_WIDTH - GOAL_WIDTH) / 2 - 8;
  const goalMax = (FIELD_WIDTH + GOAL_WIDTH) / 2 + 8;

  // 自分の陣地のパックを打ちに行く（打たない相手は、止まりかけたパックだけ押し出す）
  if (inMyHalf && (opp.attack || speed < SLOW_PUCK)) {
    // 速く自分のゴールへ向かっているパックは、打ちに行かず守る
    const rushing = puck.vy < -250 && puck.y < cpu.y + REACH;
    if (!rushing) {
      const aim = aimPoint(state, opp, random);
      const length = Math.hypot(aim.x - puck.x, aim.y - puck.y) || 1;
      const dx = (aim.x - puck.x) / length;
      const dy = (aim.y - puck.y) / length;
      // マレットがパックの「後ろ」（打つ向きの反対側）にいるか
      const along = (cpu.x - puck.x) * dx + (cpu.y - puck.y) * dy;
      if (along > -REACH * 0.4) {
        // 後ろに回り込む。パックをはさんで向こう側にいるときは、横によけてから回る（自分のゴールへ押し込まないように）
        const side = (cpu.x - puck.x) * -dy + (cpu.y - puck.y) * dx;
        if (along > 0 && Math.abs(side) < REACH + 4) {
          const sign = side >= 0 ? 1 : -1;
          return { x: puck.x - dy * sign * (REACH + 12), y: puck.y + dx * sign * (REACH + 12) };
        }
        return { x: puck.x - dx * (REACH + 8), y: puck.y - dy * (REACH + 8) };
      }
      // 打ち抜く（打たない相手は、そっと押すだけ）
      const through = opp.attack ? 36 : 6;
      return { x: puck.x + dx * through, y: puck.y + dy * through };
    }
  }

  // 守る: こちらへ来るパックは、ゴールの前で受ける位置へ。離れていくときは真ん中寄りに戻る
  let x: number;
  if (puck.vy < 0) {
    x = opp.predict ? (predictX(puck, DEFENSE_Y) ?? puck.x) : puck.x;
  } else {
    x = FIELD_WIDTH / 2 + (puck.x - FIELD_WIDTH / 2) * 0.4;
  }
  return { x: clamp(x, goalMin, goalMax), y: DEFENSE_Y };
}

// CPU のマレットの目標。state.ai（呼ぶ側で複製したもの）を書き換える
export function cpuTarget(state: HockeyState, opp: Opponent, dt: number, random: () => number): Vec {
  const memory = state.ai;
  memory.timer -= dt;
  if (memory.timer <= 0) {
    const target = decide(state, opp, random);
    // 狙いを少しずらす（同じ動きの繰り返しにならないように）
    memory.target = {
      x: target.x + (random() * 2 - 1) * opp.error,
      y: target.y + (random() * 2 - 1) * opp.error * 0.5,
    };
    memory.timer = opp.think * (0.8 + random() * 0.4);
  }
  return memory.target;
}
