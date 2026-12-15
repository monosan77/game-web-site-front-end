import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  CLEAR_DELAY_MS,
  COUNTDOWN_WARNING,
  FAST_FLOW_MS,
  GAME_OVER_DELAY_MS,
} from "@/app/play/[slug]/_games/pipeConnect/constants";
import {
  advance,
  clearBonus,
  countdownFor,
  createStage,
  enterInlet,
  flowMsFor,
  rotate,
  type Dir,
  type Segment,
  type Stage,
} from "@/app/play/[slug]/_games/pipeConnect/logic";
import {
  playClear,
  playCountdown,
  playFlow,
  playLeak,
  playLocked,
  playRotate,
  playStart,
} from "@/app/play/[slug]/_games/pipeConnect/sounds";

// フレームの間隔の上限（秒）。タブから戻ったときに水が一気に進むのを防ぐ
const MAX_FRAME_MS = 50;
// 盤面に出す文字（十字のボーナス・クリアの点）を出しておく時間
const POPUP_MS = 1100;

// ready: 最初に管を回す前 / countdown: 水が出るまで / flowing: 水が流れている / clear: 出口に届いた / over: 漏れた
export type PipePhase = "ready" | "countdown" | "flowing" | "clear" | "over";
export type Popup = { id: number; cell: number; text: string; big: boolean; at: number };

export type PipeState = {
  stage: number;
  board: Stage;
  phase: PipePhase;
  // 水が出るまでの残り（ms）
  countdown: number;
  // 水が通ったところと、いちばん先のマスを満たした割合（0〜1）
  segments: Segment[];
  progress: number;
  fast: boolean;
  score: number;
  leak: { cell: number; side: Dir } | null;
  popups: Popup[];
  // ゲームの中の時間（ms。一時停止中は進まない）。文字を消すときなどに使う
  time: number;
  // clear・over になってからの時間（ms）
  wait: number;
  // 回せなかったマス（揺らす演出をやり直すための番号つき）
  shake: { cell: number; key: number } | null;
};

function initialState(): PipeState {
  return {
    stage: 1,
    board: createStage(),
    phase: "ready",
    countdown: countdownFor(1) * 1000,
    segments: [],
    progress: 0,
    fast: false,
    score: 0,
    leak: null,
    popups: [],
    time: 0,
    wait: 0,
    shake: null,
  };
}

export function usePipeConnect({ onScoreChange, onGameOver, paused }: GameProps) {
  const [state, setState] = useState<PipeState>(initialState);
  const stateRef = useRef<PipeState | null>(null);
  if (stateRef.current === null) stateRef.current = state;
  const popupIdRef = useRef(0);

  const pausedRef = useRef(paused);
  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    pausedRef.current = paused;
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [paused, onScoreChange, onGameOver]);

  const commit = useCallback((next: PipeState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  // 時間を進める（水が出るまでの時間・水の流れ・クリアや終わりのあとの待ち）
  useEffect(() => {
    let frameId = 0;
    let last = performance.now();
    let gameOverSent = false;

    const frame = (now: number) => {
      const dt = Math.min(now - last, MAX_FRAME_MS);
      last = now;
      frameId = requestAnimationFrame(frame);
      const current = stateRef.current!;
      if (pausedRef.current || current.phase === "ready") return;

      const s: PipeState = { ...current, time: current.time + dt };
      const scoreBefore = s.score;
      s.popups = s.popups.filter((popup) => s.time - popup.at < POPUP_MS);

      if (s.phase === "countdown") {
        const before = s.countdown;
        s.countdown = Math.max(0, before - dt);
        if (
          s.countdown > 0 &&
          s.countdown <= COUNTDOWN_WARNING * 1000 &&
          Math.ceil(before / 1000) !== Math.ceil(s.countdown / 1000)
        ) {
          playCountdown();
        }
        if (s.countdown === 0) startFlow(s);
      } else if (s.phase === "flowing") {
        s.progress += dt / (s.fast ? FAST_FLOW_MS : flowMsFor(s.stage));
        while (s.phase === "flowing" && s.progress >= 1) {
          s.progress -= 1;
          step(s, advance(s.board, s.segments));
        }
        if (s.phase !== "flowing") s.progress = 1;
      } else if (s.phase === "clear") {
        s.wait += dt;
        if (s.wait >= CLEAR_DELAY_MS) {
          const stage = s.stage + 1;
          Object.assign(s, {
            stage,
            board: createStage(),
            phase: "countdown",
            countdown: countdownFor(stage) * 1000,
            segments: [],
            progress: 0,
            fast: false,
            wait: 0,
            shake: null,
          });
        }
      } else if (s.phase === "over") {
        s.wait += dt;
        if (s.wait >= GAME_OVER_DELAY_MS && !gameOverSent) {
          gameOverSent = true;
          callbacksRef.current.onGameOver(s.score);
        }
      }

      if (s.score !== scoreBefore) callbacksRef.current.onScoreChange(s.score);
      commit(s);
    };

    // 水が入口から出始める
    const startFlow = (s: PipeState) => {
      s.phase = "flowing";
      s.progress = 0;
      playStart();
      step(s, enterInlet(s.board.pipes, s.board.inlet));
    };

    // 水が次へ進んだ結果を、状態に入れる
    const step = (s: PipeState, result: ReturnType<typeof advance>) => {
      if (result.type === "enter") {
        s.segments = [...s.segments, result.segment];
        s.score += result.points;
        playFlow(s.segments.length, result.crossed);
        if (result.crossed) {
          s.popups = [...s.popups, popup(result.segment.cell, `十字！ +${result.points}`, false, s.time)];
        }
      } else if (result.type === "clear") {
        const bonus = clearBonus(s.stage);
        s.score += bonus;
        s.phase = "clear";
        s.wait = 0;
        s.fast = false;
        s.popups = [...s.popups, popup(s.board.outlet.cell, `クリア！ +${bonus.toLocaleString()}`, true, s.time)];
        playClear();
      } else {
        s.phase = "over";
        s.wait = 0;
        s.leak = { cell: result.cell, side: result.side };
        playLeak();
      }
    };

    const popup = (cell: number, text: string, big: boolean, at: number): Popup => ({
      id: ++popupIdRef.current,
      cell,
      text,
      big,
      at,
    });

    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [commit]);

  // マスを押した。水が入った管は回せない
  const tap = useCallback(
    (cell: number) => {
      const s = stateRef.current!;
      if (pausedRef.current || s.phase === "clear" || s.phase === "over") return;
      primeAudio();
      if (s.segments.some((segment) => segment.cell === cell)) {
        playLocked();
        commit({ ...s, shake: { cell, key: (s.shake?.key ?? 0) + 1 } });
        return;
      }
      playRotate();
      commit({
        ...s,
        board: { ...s.board, pipes: rotate(s.board.pipes, cell) },
        // 最初に回したときから、水が出るまでの時間を数える
        phase: s.phase === "ready" ? "countdown" : s.phase,
      });
    },
    [commit],
  );

  // 早送り。水が出る前なら、すぐに出して早送りにする
  const fastForward = useCallback(() => {
    const s = stateRef.current!;
    if (pausedRef.current || (s.phase !== "countdown" && s.phase !== "flowing") || s.fast) return;
    primeAudio();
    commit({ ...s, fast: true, countdown: s.phase === "countdown" ? 1 : s.countdown });
  }, [commit]);

  return { state, tap, fastForward };
}
