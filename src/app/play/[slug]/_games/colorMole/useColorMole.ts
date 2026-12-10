import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import { GAME_OVER_DELAY_MS } from "@/app/play/[slug]/_games/colorMole/constants";
import {
  createInitialState,
  hit,
  setHammer,
  start,
  step,
  type HammerColor,
  type Mole,
  type MoleEvent,
  type MoleGameState,
  type MolePhase,
} from "@/app/play/[slug]/_games/colorMole/logic";
import {
  playBoom,
  playEscape,
  playHit,
  playOver,
  playRainbow,
  playSwitch,
  playWrong,
} from "@/app/play/[slug]/_games/colorMole/sounds";

// 1回の画面の更新で進める時間の上限（秒）。タブを離れて戻ったときに一気に進まないようにする
const MAX_FRAME_DELTA = 0.1;
// 穴の上に出す文字（+150・ミスなど）が消えるまでの時間（ms）
const POPUP_MS = 700;
// ハンマーの色を変えるキー（KeyboardEvent.key）
const COLOR_KEYS: Record<string, HammerColor> = { "1": 0, "2": 1, "3": 2, a: 0, s: 1, d: 2 };

export type Popup = { id: number; hole: number; text: string; tone: "good" | "great" | "bad" };

// 画面に出す分だけの、状態の写し
export type MoleView = {
  phase: MolePhase;
  moles: Mole[];
  hammer: HammerColor;
  score: number;
  combo: number;
  misses: number;
};

function snapshot(state: MoleGameState): MoleView {
  return {
    phase: state.phase,
    moles: state.moles.map((mole) => ({ ...mole })),
    hammer: state.hammer,
    score: state.score,
    combo: state.combo,
    misses: state.misses,
  };
}

export function useColorMole({ onScoreChange, onGameOver, paused }: GameProps) {
  const stateRef = useRef<MoleGameState | null>(null);
  if (stateRef.current === null) stateRef.current = createInitialState();
  const [view, setView] = useState<MoleView>(() => snapshot(createInitialState()));
  const [popups, setPopups] = useState<Popup[]>([]);
  const popupIdRef = useRef(0);
  // ミスしたときに盤を揺らす（番号が変わるたびに揺れ直す）
  const [shakeId, setShakeId] = useState(0);

  const pausedRef = useRef(paused);
  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    pausedRef.current = paused;
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [paused, onScoreChange, onGameOver]);

  // リスタートでコンポーネントが作り直されたら、遅らせた処理を止める
  const aliveRef = useRef(true);
  const timersRef = useRef<number[]>([]);
  useEffect(() => {
    aliveRef.current = true;
    const timers = timersRef.current;
    return () => {
      aliveRef.current = false;
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);
  const later = useCallback((callback: () => void, ms: number) => {
    timersRef.current.push(
      window.setTimeout(() => {
        if (aliveRef.current) callback();
      }, ms),
    );
  }, []);

  const addPopup = useCallback(
    (hole: number, text: string, tone: Popup["tone"]) => {
      const id = ++popupIdRef.current;
      setPopups((list) => [...list, { id, hole, text, tone }]);
      later(() => setPopups((list) => list.filter((popup) => popup.id !== id)), POPUP_MS);
    },
    [later],
  );

  const handleEvents = useCallback(
    (events: MoleEvent[]) => {
      if (events.length === 0) return;
      const state = stateRef.current!;
      let scored = false;
      for (const event of events) {
        switch (event.type) {
          case "hit":
            playHit(event.rate);
            addPopup(event.hole, `+${event.points}`, event.sameColor ? "great" : "good");
            scored = true;
            break;
          case "rainbow":
            playRainbow();
            addPopup(event.hole, event.recovered ? `+${event.points} ♥` : `+${event.points}`, "great");
            scored = true;
            break;
          case "wrong":
            playWrong();
            addPopup(event.hole, "色ちがい", "bad");
            setShakeId((id) => id + 1);
            break;
          case "boom":
            playBoom();
            addPopup(event.hole, "ドカン", "bad");
            setShakeId((id) => id + 1);
            break;
          case "escape":
            playEscape();
            addPopup(event.hole, "にげた", "bad");
            break;
          case "over": {
            playOver();
            const finalScore = state.score;
            later(() => callbacksRef.current.onGameOver(finalScore), GAME_OVER_DELAY_MS);
            break;
          }
          case "spawn":
            break;
        }
      }
      if (scored) callbacksRef.current.onScoreChange(state.score);
    },
    [addPopup, later],
  );

  // ゲームループ。もぐらの動きは毎フレーム、出てからの時間で描く
  useEffect(() => {
    let frameId = 0;
    let lastTime = performance.now();
    function frame(now: number) {
      const dt = Math.min((now - lastTime) / 1000, MAX_FRAME_DELTA);
      lastTime = now;
      const state = stateRef.current!;
      if (!pausedRef.current && state.phase !== "ready") {
        handleEvents(step(state, dt));
        setView(snapshot(state));
      }
      frameId = requestAnimationFrame(frame);
    }
    frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [handleEvents]);

  const handleStart = useCallback(() => {
    primeAudio();
    start(stateRef.current!);
    setView(snapshot(stateRef.current!));
  }, []);

  const handleHit = useCallback(
    (hole: number) => {
      if (pausedRef.current) return;
      primeAudio();
      const state = stateRef.current!;
      handleEvents(hit(state, hole));
      setView(snapshot(state));
    },
    [handleEvents],
  );

  const handleHammer = useCallback((color: HammerColor) => {
    if (pausedRef.current) return;
    primeAudio();
    const state = stateRef.current!;
    if (state.hammer === color) return;
    setHammer(state, color);
    playSwitch(color);
    setView(snapshot(state));
  }, []);

  // キーボード: 1 / 2 / 3 または A / S / D で色を変える
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const color = COLOR_KEYS[event.key.toLowerCase()];
      if (color === undefined) return;
      event.preventDefault();
      handleHammer(color);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleHammer]);

  return { view, popups, shakeId, handleStart, handleHit, handleHammer };
}
