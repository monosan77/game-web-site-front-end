import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { Direction, GameProps } from "@/app/play/[slug]/_games/types";
import {
  DEFAULT_DIFFICULTY,
  DIFFICULTIES,
  DIFFICULTY_STORAGE_KEY,
  MAX_FRAME_DELTA,
  MAX_QUEUED_DIRECTIONS,
} from "@/app/play/[slug]/_games/snake/constants";
import { createEffects, drawFrame, pruneEffects, type Effects } from "@/app/play/[slug]/_games/snake/draw";
import { playCrash, playEat, playStageUp, playTurn } from "@/app/play/[slug]/_games/snake/sounds";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  FOODS_PER_STAGE,
  createInitialState,
  foodsToNextStage,
  isOpposite,
  step,
  stepInterval,
  type Difficulty,
  type Point,
  type SnakeState,
} from "@/app/play/[slug]/_games/snake/logic";

// ready: 最初の方向入力待ち / running: 進行中 / over: 終了
export type SnakePhase = "ready" | "running" | "over";

// 毎フレーム更新するゲームの状態。描画のたびに React を再レンダリングしないよう ref で持つ
type Game = {
  state: SnakeState;
  previousSnake: Point[];
  queue: Direction[];
  // 前のマスに進んでからの経過時間（ms）
  elapsed: number;
  effects: Effects;
};

// ぶつかった場所（進もうとしたマスとの境目）を返す
const CRASH_OFFSETS: Record<Direction, Point> = {
  up: { x: 0, y: -0.5 },
  down: { x: 0, y: 0.5 },
  left: { x: -0.5, y: 0 },
  right: { x: 0.5, y: 0 },
};

// 盤面の上に表示する進み具合
export type SnakeHud = {
  stage: number;
  length: number;
  foodsToNextStage: number;
};

function hudOf(state: SnakeState): SnakeHud {
  return { stage: state.stage, length: state.snake.length, foodsToNextStage: foodsToNextStage(state.eaten) };
}

function newGame(difficulty: Difficulty): Game {
  const state = createInitialState(difficulty);
  return { state, previousSnake: state.snake, queue: [], elapsed: 0, effects: createEffects() };
}

function readStoredDifficulty(): Difficulty {
  try {
    const stored = window.localStorage.getItem(DIFFICULTY_STORAGE_KEY);
    return DIFFICULTIES.some((d) => d.value === stored) ? (stored as Difficulty) : DEFAULT_DIFFICULTY;
  } catch {
    return DEFAULT_DIFFICULTY;
  }
}

function storeDifficulty(difficulty: Difficulty) {
  try {
    window.localStorage.setItem(DIFFICULTY_STORAGE_KEY, difficulty);
  } catch {
    // 保存できない環境では、次回は既定の難易度に戻るだけにする
  }
}

// Canvas を親要素の幅に合わせ、高解像度ディスプレイでもにじまないよう devicePixelRatio 倍で描く
function useCanvasSize(canvasRef: RefObject<HTMLCanvasElement | null>) {
  const sizeRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => {
      const size = entry.contentRect.width;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(size * ratio);
      canvas.height = Math.round(size * ratio);
      sizeRef.current = size;
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [canvasRef]);

  return sizeRef;
}

export function useSnakeGame(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  { onScoreChange, onGameOver, paused }: GameProps,
) {
  // SSR しないコンポーネント（_games/registry.ts）なので、初期値で localStorage を読める
  const [difficulty, setDifficulty] = useState(readStoredDifficulty);
  const [phase, setPhase] = useState<SnakePhase>("ready");
  const gameRef = useRef<Game | null>(null);
  if (gameRef.current === null) {
    gameRef.current = newGame(difficulty);
  }
  const [hud, setHud] = useState<SnakeHud>(() => hudOf(newGame(difficulty).state));
  const phaseRef = useRef<SnakePhase>("ready");
  const sizeRef = useCanvasSize(canvasRef);

  // ゲームループの effect を作り直さずに最新の値を参照する
  const pausedRef = useRef(paused);
  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    pausedRef.current = paused;
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [paused, onScoreChange, onGameOver]);

  const changePhase = useCallback((next: SnakePhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      return;
    }

    let frameId = 0;
    let lastTime = performance.now();

    function advance(game: Game, now: number) {
      const before = game.state;
      const result = step(before, game.queue.shift() ?? before.direction);
      game.previousSnake = result.state.over ? result.state.snake : before.snake;
      game.state = result.state;
      if (result.state.over && !before.over && result.gained === 0) {
        const head = result.state.snake[0];
        const offset = CRASH_OFFSETS[result.state.direction];
        game.effects.crash = { x: head.x + offset.x, y: head.y + offset.y, start: now };
        playCrash();
      } else if (result.state.direction !== before.direction) {
        playTurn();
      }
      if (result.gained > 0 && before.food) {
        const { x, y } = before.food;
        game.effects.bursts.push({ x, y, start: now });
        game.effects.popups.push({ x, y, text: `+${result.gained}`, start: now });
        game.effects.bumpStart = now;
        if (result.stageAdvanced) {
          playStageUp();
        } else {
          playEat((result.state.eaten - 1) % FOODS_PER_STAGE);
        }
      }
      if (result.gained > 0) {
        setHud(hudOf(result.state));
        callbacksRef.current.onScoreChange(result.state.score);
      }
      if (result.state.over) {
        changePhase("over");
        callbacksRef.current.onGameOver(result.state.score);
      }
    }

    function interval(game: Game) {
      return stepInterval(game.state.difficulty, game.state.eaten);
    }

    function frame(now: number) {
      const game = gameRef.current!;
      const delta = Math.min(now - lastTime, MAX_FRAME_DELTA);
      lastTime = now;

      if (phaseRef.current === "running" && !pausedRef.current) {
        game.elapsed += delta;
        while (phaseRef.current === "running" && game.elapsed >= interval(game)) {
          game.elapsed -= interval(game);
          advance(game, now);
        }
      }

      const size = sizeRef.current;
      if (size > 0) {
        const ratio = canvas!.width / size;
        ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
        const progress = phaseRef.current === "running" ? game.elapsed / interval(game) : 1;
        pruneEffects(game.effects, now);
        drawFrame(ctx!, size, {
          state: game.state,
          previousSnake: game.previousSnake,
          progress,
          time: now,
          effects: game.effects,
        });
      }
      frameId = requestAnimationFrame(frame);
    }

    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [canvasRef, sizeRef, changePhase]);

  // 難易度はゲームを始める前だけ変えられる
  const canChangeDifficulty = phase === "ready";
  const changeDifficulty = useCallback((next: Difficulty) => {
    if (phaseRef.current !== "ready") {
      return;
    }
    setDifficulty(next);
    storeDifficulty(next);
    gameRef.current = newGame(next);
  }, []);

  // 方向入力。進行方向・直前の入力と同じ方向や真後ろへの転換は受け付けない
  const handleDirection = useCallback(
    (direction: Direction) => {
      const game = gameRef.current;
      if (!game || pausedRef.current || phaseRef.current === "over") {
        return;
      }
      primeAudio();
      const last = game.queue.at(-1) ?? game.state.direction;
      if (direction === last && phaseRef.current === "running") {
        return;
      }
      if (isOpposite(last, direction) || game.queue.length >= MAX_QUEUED_DIRECTIONS) {
        return;
      }
      if (direction !== game.state.direction || game.queue.length > 0) {
        game.queue.push(direction);
      }
      if (phaseRef.current === "ready") {
        game.elapsed = 0;
        changePhase("running");
      }
    },
    [changePhase],
  );

  return { phase, hud, difficulty, canChangeDifficulty, changeDifficulty, handleDirection };
}
