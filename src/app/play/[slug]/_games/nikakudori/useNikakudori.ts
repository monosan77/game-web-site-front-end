import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import { CLEAR_DELAY_MS, NOTICE_MS } from "@/app/play/[slug]/_games/nikakudori/constants";
import {
  EMPTY,
  PLAY_CELLS,
  canMatch,
  createBoard,
  findMove,
  findPath,
  remainingTiles,
  removePair,
  reshuffle,
  scoreFor,
  totalSeconds,
  type Tiles,
} from "@/app/play/[slug]/_games/nikakudori/logic";
import {
  playClear,
  playHint,
  playMatch,
  playMistake,
  playSelect,
  playShuffle,
} from "@/app/play/[slug]/_games/nikakudori/sounds";

// ready: スタート前（牌は伏せておく） / playing: 解いている / cleared: クリアの演出中
export type NikakudoriPhase = "ready" | "playing" | "cleared";

export type Counts = { mistakes: number; hints: number; shuffles: number };
export type ClearResult = { seconds: number; total: number; score: number };

// 消したペアの線と、消えていく牌（key を変えて演出をやり直す）
export type MatchEffect = { cells: [number, number]; kind: number; path: number[]; key: number };
export type MissEffect = { cells: number[]; key: number };
export type Notice = { text: string; key: number };

const TOTAL_TILES = PLAY_CELLS.length;
const TIMER_TICK_MS = 200;

export function useNikakudori({ onScoreChange, onGameOver, paused }: GameProps) {
  const [phase, setPhase] = useState<NikakudoriPhase>("ready");
  const phaseRef = useRef<NikakudoriPhase>("ready");
  // 盤面はスタート前に作っておく（伏せたまま見せる）
  const [tiles, setTiles] = useState<Tiles>(createBoard);
  const tilesRef = useRef<Tiles>(tiles);
  const [selected, setSelected] = useState<number | null>(null);
  const selectedRef = useRef<number | null>(null);
  const [counts, setCounts] = useState<Counts>({ mistakes: 0, hints: 0, shuffles: 0 });
  const countsRef = useRef<Counts>(counts);
  const [hint, setHint] = useState<[number, number] | null>(null);
  const hintRef = useRef<[number, number] | null>(null);
  const [match, setMatch] = useState<MatchEffect | null>(null);
  const [miss, setMiss] = useState<MissEffect | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  // 経過時間（ms）。一時停止中は進めない
  const [elapsed, setElapsed] = useState(0);
  const elapsedRef = useRef(0);
  const [result, setResult] = useState<ClearResult | null>(null);

  const pausedRef = useRef(paused);
  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    pausedRef.current = paused;
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [paused, onScoreChange, onGameOver]);

  const aliveRef = useRef(true);
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const changePhase = useCallback((next: NikakudoriPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const changeTiles = useCallback((next: Tiles) => {
    tilesRef.current = next;
    setTiles(next);
  }, []);

  const changeSelected = useCallback((cell: number | null) => {
    selectedRef.current = cell;
    setSelected(cell);
  }, []);

  const changeHint = useCallback((pair: [number, number] | null) => {
    hintRef.current = pair;
    setHint(pair);
  }, []);

  const changeCounts = useCallback((update: Partial<Counts>) => {
    countsRef.current = { ...countsRef.current, ...update };
    setCounts(countsRef.current);
  }, []);

  const showNotice = useCallback((text: string) => {
    setNotice((prev) => ({ text, key: (prev?.key ?? 0) + 1 }));
  }, []);

  // 案内は少したったら消す
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = now - last;
      last = now;
      if (phaseRef.current !== "playing" || pausedRef.current) return;
      elapsedRef.current += delta;
      setElapsed(elapsedRef.current);
    }, TIMER_TICK_MS);
    return () => window.clearInterval(timer);
  }, []);

  const canPlay = () => phaseRef.current === "playing" && !pausedRef.current;

  const start = useCallback(() => {
    if (phaseRef.current !== "ready" || pausedRef.current) return;
    primeAudio();
    changePhase("playing");
  }, [changePhase]);

  const clear = useCallback(() => {
    changePhase("cleared");
    changeSelected(null);
    const { mistakes, hints, shuffles } = countsRef.current;
    const seconds = Math.floor(elapsedRef.current / 1000);
    const total = totalSeconds(seconds, mistakes, hints, shuffles);
    const score = scoreFor(total);
    setResult({ seconds, total, score });
    callbacksRef.current.onScoreChange(score);
    playClear();
    window.setTimeout(() => {
      if (aliveRef.current) callbacksRef.current.onGameOver(score);
    }, CLEAR_DELAY_MS);
  }, [changePhase, changeSelected]);

  const select = useCallback(
    (cell: number) => {
      const current = tilesRef.current;
      if (!canPlay() || current[cell] === EMPTY) return;
      primeAudio();
      const first = selectedRef.current;
      if (first === null) {
        changeSelected(cell);
        playSelect();
        return;
      }
      if (first === cell) {
        changeSelected(null);
        return;
      }
      changeSelected(null);
      if (!canMatch(current, first, cell)) {
        changeCounts({ mistakes: countsRef.current.mistakes + 1 });
        setMiss((prev) => ({ cells: [first, cell], key: (prev?.key ?? 0) + 1 }));
        playMistake();
        return;
      }
      const path = findPath(current, first, cell) ?? [first, cell];
      let next = removePair(current, first, cell);
      setMatch((prev) => ({ cells: [first, cell], kind: current[first], path, key: (prev?.key ?? 0) + 1 }));
      const shownHint = hintRef.current;
      if (shownHint && (shownHint.includes(first) || shownHint.includes(cell))) changeHint(null);
      const remaining = remainingTiles(next);
      if (remaining === 0) {
        changeTiles(next);
        clear();
        return;
      }
      playMatch(1 - remaining / TOTAL_TILES);
      if (!findMove(next)) {
        next = reshuffle(next);
        changeHint(null);
        changeCounts({ shuffles: countsRef.current.shuffles + 1 });
        showNotice("手詰まり！ シャッフルしました");
        playShuffle();
      }
      changeTiles(next);
    },
    [changeCounts, changeHint, changeSelected, changeTiles, clear, showNotice],
  );

  // 消せるペアを1組光らせる。光っている間にもう一度押しても数えない
  const showHint = useCallback(() => {
    if (!canPlay() || hintRef.current) return;
    const move = findMove(tilesRef.current, Math.random);
    if (!move) return;
    primeAudio();
    changeHint(move);
    changeSelected(null);
    changeCounts({ hints: countsRef.current.hints + 1 });
    playHint();
  }, [changeCounts, changeHint, changeSelected]);

  // キーボード: H でヒント・Esc で選択を外す
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === "h" || event.key === "H") showHint();
      else if (event.key === "Escape") changeSelected(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [changeSelected, showHint]);

  return {
    phase,
    tiles,
    selected,
    counts,
    hint,
    match,
    miss,
    notice,
    elapsed,
    result,
    remaining: remainingTiles(tiles),
    total: TOTAL_TILES,
    start,
    select,
    showHint,
  };
}
