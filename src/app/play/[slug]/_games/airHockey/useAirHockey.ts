import { useCallback, useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import {
  addPopup,
  addRing,
  burst,
  createCanvasEffects,
  shake,
  updateCanvasEffects,
  type CanvasEffects,
} from "@/app/play/[slug]/_games/canvasEffects";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  COLORS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  GAME_OVER_DELAY_MS,
  GOAL_POINTS_PER_MATCH,
  MATCH_END_DELAY_MS,
  MAX_FRAME_DELTA,
  PUCK_MAX_SPEED,
  TOUCH_OFFSET,
} from "@/app/play/[slug]/_games/airHockey/constants";
import { TRAIL_LENGTH, drawFrame, type Trail } from "@/app/play/[slug]/_games/airHockey/draw";
import {
  createInitialState,
  nextMatch,
  start,
  update,
  type HockeyEvent,
  type HockeyState,
  type Phase,
  type Vec,
} from "@/app/play/[slug]/_games/airHockey/logic";
import { playGoal, playHit, playLose, playWall, playWin } from "@/app/play/[slug]/_games/airHockey/sounds";

export type HockeyHud = {
  match: number;
  phase: Phase;
  playerGoals: number;
  cpuGoals: number;
  // 勝ち負けの表示（決着してから少し待って出す）
  result: { outcome: "win" | "lose"; goalPoints: number; winPoints: number } | null;
};

function hudOf(state: HockeyState): Omit<HockeyHud, "result"> {
  return { match: state.match, phase: state.phase, playerGoals: state.playerGoals, cpuGoals: state.cpuGoals };
}

const KEY_DIRECTIONS: Record<string, { dx: number; dy: number }> = {
  ArrowLeft: { dx: -1, dy: 0 },
  a: { dx: -1, dy: 0 },
  ArrowRight: { dx: 1, dy: 0 },
  d: { dx: 1, dy: 0 },
  ArrowUp: { dx: 0, dy: -1 },
  w: { dx: 0, dy: -1 },
  ArrowDown: { dx: 0, dy: 1 },
  s: { dx: 0, dy: 1 },
};
// キーで動かすとき、マレットの少し先を目標にする（速さの上限で動く）
const KEY_LEAD = 60;
// 同じ音が続けて鳴りすぎないように空ける間（秒）
const SOUND_GAP = 0.06;

function playEvents(effects: CanvasEffects, events: HockeyEvent[], now: number, lastSound: Record<string, number>) {
  for (const event of events) {
    switch (event.type) {
      case "hit": {
        const power = Math.min(1, event.speed / PUCK_MAX_SPEED);
        if (power > 0.35) {
          burst(effects, event.x, event.y, { color: COLORS.spark, count: Math.round(4 + power * 10), speed: 160 });
        }
        if (power > 0.7) shake(effects, 3, 0.15);
        if (now - (lastSound.hit ?? -1) >= SOUND_GAP) {
          lastSound.hit = now;
          playHit(event.speed);
        }
        break;
      }
      case "wall":
        if (event.speed > 120 && now - (lastSound.wall ?? -1) >= SOUND_GAP) {
          lastSound.wall = now;
          playWall(event.speed);
        }
        break;
      case "goal": {
        const byPlayer = event.by === "player";
        const y = byPlayer ? 8 : FIELD_HEIGHT - 8;
        const color = byPlayer ? COLORS.player : COLORS.cpu;
        burst(effects, event.x, y, { color, count: 30, speed: 260, size: 5, life: 0.8 });
        addRing(effects, event.x, y, { color, radius: 90, width: 5, life: 0.6 });
        addPopup(effects, FIELD_WIDTH / 2, FIELD_HEIGHT / 2 - 10, byPlayer ? "GOAL!" : "LOST...", {
          color: byPlayer ? COLORS.popup : "#ffffff",
          size: 34,
          life: 1.1,
        });
        if (byPlayer && event.points > 0) {
          addPopup(effects, FIELD_WIDTH / 2, FIELD_HEIGHT / 2 + 26, `+${event.points}`, { size: 18, life: 1.1 });
        }
        shake(effects, byPlayer ? 6 : 8, 0.35);
        playGoal(byPlayer);
        break;
      }
      case "matchEnd":
        if (event.outcome === "win") playWin();
        else playLose();
        break;
    }
  }
}

// Canvas の表示幅を測り、解像度を合わせる
function useCanvasWidth(canvasRef: RefObject<HTMLCanvasElement | null>) {
  const widthRef = useRef(0);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(width * (FIELD_HEIGHT / FIELD_WIDTH) * ratio);
      widthRef.current = width;
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [canvasRef]);
  return widthRef;
}

export function useAirHockey(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  { onScoreChange, onGameOver, paused }: GameProps,
) {
  const gameRef = useRef<HockeyState | null>(null);
  if (gameRef.current === null) gameRef.current = createInitialState();
  const effectsRef = useRef<CanvasEffects | null>(null);
  if (effectsRef.current === null) effectsRef.current = createCanvasEffects();
  const trailRef = useRef<Trail>([]);
  const [hud, setHud] = useState<HockeyHud>(() => ({ ...hudOf(createInitialState()), result: null }));
  const widthRef = useCanvasWidth(canvasRef);

  // あなたのマレットの目標（論理座標）。指・マウスで決まり、キーを押している間はキーが優先
  const targetRef = useRef<Vec | null>(null);
  const touchingRef = useRef(false);
  const heldKeysRef = useRef(new Set<string>());

  const pausedRef = useRef(paused);
  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    pausedRef.current = paused;
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [paused, onScoreChange, onGameOver]);

  // リスタートでコンポーネントが作り直されたら、遅らせた処理を止める
  const aliveRef = useRef(true);
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const begin = useCallback(() => {
    const state = gameRef.current!;
    if (pausedRef.current || state.phase !== "ready") return;
    gameRef.current = start(state);
    setHud((hud) => ({ ...hud, ...hudOf(gameRef.current!) }));
  }, []);

  // ゲームループ
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let frameId = 0;
    let lastTime = performance.now();
    const lastSound: Record<string, number> = {};

    function frame(now: number) {
      const dt = Math.min((now - lastTime) / 1000, MAX_FRAME_DELTA);
      lastTime = now;
      const effects = effectsRef.current!;
      let state = gameRef.current!;

      if (!pausedRef.current) {
        let dx = 0;
        let dy = 0;
        for (const key of heldKeysRef.current) {
          dx += KEY_DIRECTIONS[key]?.dx ?? 0;
          dy += KEY_DIRECTIONS[key]?.dy ?? 0;
        }
        const target =
          dx !== 0 || dy !== 0
            ? { x: state.player.x + Math.sign(dx) * KEY_LEAD, y: state.player.y + Math.sign(dy) * KEY_LEAD }
            : targetRef.current;
        if (dx !== 0 || dy !== 0) targetRef.current = null;

        const previous = state;
        const result = update(state, dt, { target });
        state = result.state;
        playEvents(effects, result.events, now / 1000, lastSound);
        updateCanvasEffects(effects, dt);

        const trail = trailRef.current;
        trail.unshift({ x: state.puck.x, y: state.puck.y });
        if (trail.length > TRAIL_LENGTH) trail.pop();

        if (state.score !== previous.score) callbacksRef.current.onScoreChange(state.score);
        if (
          state.phase !== previous.phase ||
          state.playerGoals !== previous.playerGoals ||
          state.cpuGoals !== previous.cpuGoals
        ) {
          setHud((hud) => ({ ...hud, ...hudOf(state) }));
        }
        const end = result.events.find((event) => event.type === "matchEnd");
        if (end?.type === "matchEnd") {
          const match = state.match;
          const goalPoints = state.playerGoals * GOAL_POINTS_PER_MATCH * match;
          window.setTimeout(() => {
            if (!aliveRef.current) return;
            setHud((hud) => ({ ...hud, result: { outcome: end.outcome, goalPoints, winPoints: end.points } }));
          }, MATCH_END_DELAY_MS);
          if (end.outcome === "lose") {
            const finalScore = state.score;
            window.setTimeout(() => {
              if (aliveRef.current) callbacksRef.current.onGameOver(finalScore);
            }, GAME_OVER_DELAY_MS);
          }
        }
      }
      gameRef.current = state;

      const width = widthRef.current;
      if (width > 0) {
        const ratio = canvas!.width / width;
        ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
        drawFrame(ctx!, width, state, effects, trailRef.current);
      }
      frameId = requestAnimationFrame(frame);
    }
    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [canvasRef, widthRef]);

  // キーボード: 押している間だけ動かす。最初の矢印キーでスタート
  useEffect(() => {
    const held = heldKeysRef.current;
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea")) return;
      if (!(event.key in KEY_DIRECTIONS)) return;
      event.preventDefault();
      held.add(event.key);
      primeAudio();
      begin();
    }
    function onKeyUp(event: KeyboardEvent) {
      held.delete(event.key);
    }
    function onBlur() {
      held.clear();
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [begin]);

  // 指・マウスの位置を論理座標にする。指のときはマレットを指の少し上に出す
  const toField = useCallback(
    (event: PointerEvent<HTMLElement>): Vec | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0) return null;
      const scale = FIELD_WIDTH / rect.width;
      const offset = event.pointerType === "mouse" ? 0 : TOUCH_OFFSET;
      return { x: (event.clientX - rect.left) * scale, y: (event.clientY - rect.top) * scale - offset };
    },
    [canvasRef],
  );

  const pointerHandlers = {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      // 盤面の上のボタン（次の対戦へ）の操作は対象外
      if (event.target instanceof Element && event.target.closest("button")) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      touchingRef.current = true;
      primeAudio();
      targetRef.current = toField(event);
      begin();
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      // 指は触れている間だけ追従する（マウスは押していなくても追従する）
      if (event.pointerType !== "mouse" && !touchingRef.current) return;
      targetRef.current = toField(event);
    },
    onPointerUp() {
      touchingRef.current = false;
      // スマホでは指を離したときでないと音を鳴らせるようにならない
      primeAudio();
    },
    onPointerCancel() {
      touchingRef.current = false;
    },
  };

  const handleNextMatch = useCallback(() => {
    primeAudio();
    const state = gameRef.current!;
    if (state.phase !== "matchEnd") return;
    gameRef.current = nextMatch(state);
    targetRef.current = null;
    trailRef.current = [];
    setHud({ ...hudOf(gameRef.current), result: null });
  }, []);

  return { hud, pointerHandlers, handleNextMatch };
}
