import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import type { GridRect } from "@/app/play/[slug]/_games/useGridRect";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  END_DELAY_MS,
  MISS_MS,
  TARGET,
  TIME_LIMIT,
  VANISH_MS,
  WARNING_SECONDS,
} from "@/app/play/[slug]/_games/makeTen/constants";
import {
  clearRect,
  createBoard,
  findMove,
  pointsFor,
  remainingCells,
  sumOf,
  timeBonus,
  type Board,
} from "@/app/play/[slug]/_games/makeTen/logic";
import { playClear, playEnd, playMiss, playSum, playTick } from "@/app/play/[slug]/_games/makeTen/sounds";

// ready: スタート前（数字は伏せておく） / playing: 遊んでいる / over: 終わりの演出中
export type MakeTenPhase = "ready" | "playing" | "over";
// 終わった理由: 時間切れ・全部消した・もう消せる四角がない
export type EndReason = "timeUp" | "allCleared" | "noMoves";
export type EndResult = { reason: EndReason; bonus: number; score: number };
// 消えていく数字（key を変えて演出をやり直す）
export type Vanish = { cells: number[]; values: number[]; points: number; key: number };

const TIMER_TICK_MS = 100;

export function useMakeTen({ onScoreChange, onGameOver, paused }: GameProps) {
  const [phase, setPhase] = useState<MakeTenPhase>("ready");
  const phaseRef = useRef<MakeTenPhase>("ready");
  const [board, setBoard] = useState<Board>(() => createBoard());
  const boardRef = useRef<Board>(board);
  // 囲んでいる範囲（盤面の向きの行・列）
  const [selection, setSelection] = useState<GridRect | null>(null);
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const [vanish, setVanish] = useState<Vanish | null>(null);
  // 10 にならずに離した範囲（揺らして知らせる）
  const [miss, setMiss] = useState<{ rect: GridRect; key: number } | null>(null);
  // 残り時間（ms）。一時停止中は減らさない
  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT * 1000);
  const timeLeftRef = useRef(TIME_LIMIT * 1000);
  const [result, setResult] = useState<EndResult | null>(null);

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

  const finish = useCallback((reason: EndReason) => {
    if (phaseRef.current !== "playing") return;
    phaseRef.current = "over";
    setPhase("over");
    setSelection(null);
    const bonus = reason === "allCleared" ? timeBonus(Math.floor(timeLeftRef.current / 1000)) : 0;
    const finalScore = scoreRef.current + bonus;
    scoreRef.current = finalScore;
    setScore(finalScore);
    setResult({ reason, bonus, score: finalScore });
    callbacksRef.current.onScoreChange(finalScore);
    playEnd(reason === "allCleared");
    window.setTimeout(() => {
      if (aliveRef.current) callbacksRef.current.onGameOver(finalScore);
    }, END_DELAY_MS);
  }, []);

  // 残り時間を減らす。残りが少なくなったら1秒ごとに音を鳴らす
  useEffect(() => {
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = now - last;
      last = now;
      if (phaseRef.current !== "playing" || pausedRef.current) return;
      const before = timeLeftRef.current;
      const after = Math.max(0, before - delta);
      timeLeftRef.current = after;
      setTimeLeft(after);
      if (after > 0 && Math.ceil(after / 1000) < Math.ceil(before / 1000) && after <= WARNING_SECONDS * 1000) {
        playTick();
      }
      if (after === 0) finish("timeUp");
    }, TIMER_TICK_MS);
    return () => window.clearInterval(timer);
  }, [finish]);

  // 消えていく演出は少したったら片付ける
  useEffect(() => {
    if (!vanish) return;
    const timer = window.setTimeout(() => setVanish(null), VANISH_MS);
    return () => window.clearTimeout(timer);
  }, [vanish]);

  useEffect(() => {
    if (!miss) return;
    const timer = window.setTimeout(() => setMiss(null), MISS_MS);
    return () => window.clearTimeout(timer);
  }, [miss]);

  const canPlay = () => phaseRef.current === "playing" && !pausedRef.current;

  const start = useCallback(() => {
    if (phaseRef.current !== "ready" || pausedRef.current) return;
    primeAudio();
    phaseRef.current = "playing";
    setPhase("playing");
  }, []);

  // 一時停止したら、囲んでいる途中の範囲を消す（描画中に前の値と比べて直す）
  const [wasPaused, setWasPaused] = useState(paused);
  if (wasPaused !== paused) {
    setWasPaused(paused);
    if (paused) setSelection(null);
  }

  const lastSumRef = useRef(0);
  const onStart = useCallback(() => {
    if (!canPlay()) return false;
    primeAudio();
    lastSumRef.current = -1;
    return true;
  }, []);

  const onChange = useCallback((rect: GridRect) => {
    if (!canPlay()) return;
    setSelection(rect);
    const sum = sumOf(boardRef.current, rect);
    if (sum !== lastSumRef.current && sum > 0 && sum <= TARGET) playSum(sum === TARGET);
    lastSumRef.current = sum;
  }, []);

  const onEnd = useCallback(
    (rect: GridRect, canceled: boolean) => {
      setSelection(null);
      // スマホでは指を離したときでないと音を鳴らせるようにならない
      primeAudio();
      if (canceled || !canPlay()) return;
      const current = boardRef.current;
      const outcome = clearRect(current, rect);
      if (!outcome) {
        // 数字を囲んでいたのに 10 でなかったら、囲みを揺らして知らせる（何もないところを押しただけなら何もしない）
        if (sumOf(current, rect) > 0) {
          playMiss();
          setMiss((prev) => ({ rect, key: (prev?.key ?? 0) + 1 }));
        }
        return;
      }
      const { board: next, cleared } = outcome;
      boardRef.current = next;
      setBoard(next);
      const points = pointsFor(cleared.length);
      scoreRef.current += points;
      setScore(scoreRef.current);
      callbacksRef.current.onScoreChange(scoreRef.current);
      setVanish((prev) => ({
        cells: cleared,
        values: cleared.map((cell) => current[cell]),
        points,
        key: (prev?.key ?? 0) + 1,
      }));
      playClear(cleared.length);
      if (remainingCells(next) === 0) finish("allCleared");
      else if (!findMove(next)) finish("noMoves");
    },
    [finish],
  );

  return {
    phase,
    board,
    selection,
    selectionSum: selection ? sumOf(board, selection) : 0,
    score,
    vanish,
    miss,
    timeLeft,
    result,
    remaining: remainingCells(board),
    start,
    onStart,
    onChange,
    onEnd,
  };
}
