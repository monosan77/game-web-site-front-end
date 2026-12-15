import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  CLEAR_STEP_MS,
  COLS,
  DRAG_HIT_RADIUS,
  FALL_MS,
  GAME_OVER_DELAY_MS,
  MAX_COMBO_BONUS,
  MOVE_LIMIT,
  MOVE_WARNING,
  ROWS,
  TIME_LIMIT,
} from "@/app/play/[slug]/_games/dropCombo/constants";
import {
  CELL_COUNT,
  clearAndFall,
  createBoard,
  findGroups,
  movePoints,
  swap,
  type Board,
  type Group,
} from "@/app/play/[slug]/_games/dropCombo/logic";
import { playCombo, playEnd, playPick, playSwap, playTick } from "@/app/play/[slug]/_games/dropCombo/sounds";

const TIMER_TICK_MS = 50;

// ready: 最初につかむ前 / idle: つかんでいない / holding: つかんで動かしている / resolving: 消えて落ちている / over: 時間切れ
export type DropPhase = "ready" | "idle" | "holding" | "resolving" | "over";
// つかんでいるドロップ。cell は今いるマス、x・y は指の位置（盤面に対する割合 0〜1）
export type Held = { cell: number; x: number; y: number };
// かたまりが消えたときに出す文字（形の名前と点）
export type Popup = { id: number; x: number; y: number; group: Group; combo: number };
// 消えている途中のマスと、それが何コンボ目で消えたか（演出の強さに使う）
export type Clearing = { cell: number; combo: number };
// 1回の操作の結果
export type MoveResult = { key: number; combo: number; points: number };

export function useDropCombo({ onScoreChange, onGameOver, paused }: GameProps) {
  const [board, setBoard] = useState<Board>(() => createBoard());
  const boardRef = useRef<Board | null>(null);
  if (boardRef.current === null) boardRef.current = board;
  const nextIdRef = useRef(CELL_COUNT);

  const [phase, setPhase] = useState<DropPhase>("ready");
  const phaseRef = useRef<DropPhase>("ready");
  const [held, setHeld] = useState<Held | null>(null);
  const heldRef = useRef<Held | null>(null);
  // つかんでから動かしたか（動かしたときから操作の時間を数える）
  const movedRef = useRef(false);
  const [moved, setMoved] = useState(false);

  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT * 1000);
  const timeLeftRef = useRef(TIME_LIMIT * 1000);
  const timeUpRef = useRef(false);
  const [moveLeft, setMoveLeft] = useState(MOVE_LIMIT * 1000);
  const moveLeftRef = useRef(MOVE_LIMIT * 1000);

  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const [cleared, setCleared] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const maxComboRef = useRef(0);
  // 時間切れのときに入った、最大コンボのボーナス
  const [bonus, setBonus] = useState(0);
  // 消えている途中のマスと、いまのコンボ数
  const [clearing, setClearing] = useState<Clearing[]>([]);
  const [combo, setCombo] = useState(0);
  const [popups, setPopups] = useState<Popup[]>([]);
  const popupIdRef = useRef(0);
  const [result, setResult] = useState<MoveResult | null>(null);
  // 落ちてくる演出を、落ちるたびにやり直すための番号
  const [fallKey, setFallKey] = useState(0);

  const pausedRef = useRef(paused);
  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [onScoreChange, onGameOver]);

  // リスタートでコンポーネントが作り直されたら、遅らせた処理を止める
  const aliveRef = useRef(true);
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const changePhase = useCallback((next: DropPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const changeHeld = useCallback((next: Held | null) => {
    heldRef.current = next;
    setHeld(next);
  }, []);

  const changeBoard = useCallback((next: Board) => {
    boardRef.current = next;
    setBoard(next);
  }, []);

  // 一時停止中は待つ時間を進めない
  const wait = useCallback(
    (ms: number) =>
      new Promise<boolean>((resolve) => {
        let left = ms;
        let last = performance.now();
        const timer = window.setInterval(() => {
          const now = performance.now();
          if (!pausedRef.current) left -= now - last;
          last = now;
          if (!aliveRef.current) {
            window.clearInterval(timer);
            resolve(false);
          } else if (left <= 0) {
            window.clearInterval(timer);
            resolve(true);
          }
        }, 16);
      }),
    [],
  );

  const finish = useCallback(() => {
    if (phaseRef.current === "over") return;
    changePhase("over");
    changeHeld(null);
    playEnd();
    const earned = maxComboRef.current * MAX_COMBO_BONUS;
    if (earned > 0) {
      scoreRef.current += earned;
      setBonus(earned);
      setScore(scoreRef.current);
      callbacksRef.current.onScoreChange(scoreRef.current);
    }
    window.setTimeout(() => {
      if (aliveRef.current) callbacksRef.current.onGameOver(scoreRef.current);
    }, GAME_OVER_DELAY_MS);
  }, [changeHeld, changePhase]);

  // 並んだところを消して落とすのを、消えるところがなくなるまでくり返す（落ちてきてそろった分もコンボに数える）
  const resolve = useCallback(async () => {
    changePhase("resolving");
    const all: Group[] = [];
    for (;;) {
      const groups = findGroups(boardRef.current!);
      if (groups.length === 0) break;
      for (const group of groups) {
        all.push(group);
        const count = all.length;
        setCombo(count);
        setClearing((prev) => [...prev, ...group.cells.map((cell) => ({ cell, combo: count }))]);
        // 文字はかたまりの真ん中に出す
        const x = group.cells.reduce((sum, cell) => sum + (cell % COLS) + 0.5, 0) / group.cells.length / COLS;
        const y = group.cells.reduce((sum, cell) => sum + Math.floor(cell / COLS) + 0.5, 0) / group.cells.length / ROWS;
        const popup = { id: ++popupIdRef.current, x, y, group, combo: count };
        setPopups((prev) => [...prev, popup]);
        window.setTimeout(() => {
          if (aliveRef.current) setPopups((prev) => prev.filter((p) => p !== popup));
        }, 900);
        playCombo(count, group.shape !== null && group.shape !== "four");
        if (!(await wait(CLEAR_STEP_MS))) return;
      }
      const next = clearAndFall(
        boardRef.current!,
        groups.flatMap((group) => group.cells),
        nextIdRef.current,
      );
      nextIdRef.current = next.nextId;
      changeBoard(next.board);
      setClearing([]);
      setFallKey((key) => key + 1);
      if (!(await wait(FALL_MS))) return;
    }

    if (all.length > 0) {
      const points = movePoints(all);
      scoreRef.current += points;
      setScore(scoreRef.current);
      callbacksRef.current.onScoreChange(scoreRef.current);
      setCleared((count) => count + all.reduce((sum, group) => sum + group.cells.length, 0));
      maxComboRef.current = Math.max(maxComboRef.current, all.length);
      setMaxCombo(maxComboRef.current);
      setResult((prev) => ({ key: (prev?.key ?? 0) + 1, combo: all.length, points }));
    }
    setCombo(0);
    if (timeUpRef.current) {
      finish();
    } else {
      changePhase("idle");
    }
  }, [changeBoard, changePhase, finish, wait]);

  // 指を離した・操作の時間が切れた
  const release = useCallback(() => {
    if (phaseRef.current !== "holding") return;
    changeHeld(null);
    const didMove = movedRef.current;
    movedRef.current = false;
    setMoved(false);
    moveLeftRef.current = MOVE_LIMIT * 1000;
    setMoveLeft(moveLeftRef.current);
    if (didMove) {
      void resolve();
    } else if (timeUpRef.current) {
      finish();
    } else {
      changePhase("idle");
    }
  }, [changeHeld, changePhase, finish, resolve]);

  // 一時停止したら、つかんでいるドロップを離す
  useEffect(() => {
    pausedRef.current = paused;
    if (paused) release();
  }, [paused, release]);

  // 制限時間と操作の時間。制限時間は、つかんでいない間とつかんでいる間に減らす（消えている間は止める）
  useEffect(() => {
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = now - last;
      last = now;
      const current = phaseRef.current;
      if (pausedRef.current || (current !== "idle" && current !== "holding")) return;

      if (!timeUpRef.current) {
        timeLeftRef.current = Math.max(0, timeLeftRef.current - delta);
        setTimeLeft(timeLeftRef.current);
        if (timeLeftRef.current === 0) {
          timeUpRef.current = true;
          // 動かしている途中なら、その操作は最後まで続けて点に入れる
          if (current === "idle") finish();
          else if (!movedRef.current) release();
          return;
        }
      }

      if (current === "holding" && movedRef.current) {
        const before = moveLeftRef.current;
        moveLeftRef.current = Math.max(0, before - delta);
        setMoveLeft(moveLeftRef.current);
        if (
          moveLeftRef.current > 0 &&
          moveLeftRef.current <= MOVE_WARNING * 1000 &&
          Math.ceil(before / 1000) !== Math.ceil(moveLeftRef.current / 1000)
        ) {
          playTick();
        }
        if (moveLeftRef.current === 0) release();
      }
    }, TIMER_TICK_MS);
    return () => window.clearInterval(timer);
  }, [finish, release]);

  const cellAt = (x: number, y: number) => {
    const col = Math.min(COLS - 1, Math.max(0, Math.floor(x * COLS)));
    const row = Math.min(ROWS - 1, Math.max(0, Math.floor(y * ROWS)));
    return row * COLS + col;
  };

  // 押した。つかんだら true（盤面の位置は 0〜1 の割合）
  const grab = useCallback(
    (x: number, y: number): boolean => {
      const current = phaseRef.current;
      if (pausedRef.current || (current !== "ready" && current !== "idle")) return false;
      primeAudio();
      setResult(null);
      changeHeld({ cell: cellAt(x, y), x, y });
      changePhase("holding");
      playPick();
      return true;
    },
    [changeHeld, changePhase],
  );

  // 指を動かした。指がマスの真ん中近くに入ったら、そのマスまで1マスずつ入れ替えながら進む（ななめにも動く）
  const drag = useCallback(
    (x: number, y: number) => {
      const current = heldRef.current;
      if (!current || phaseRef.current !== "holding") return;
      let cell = current.cell;
      let next = boardRef.current!;
      // マスの真ん中から離れている（マスの境目や角の近く）あいだは入れ替えない
      const fx = x * COLS;
      const fy = y * ROWS;
      const col = Math.min(COLS - 1, Math.max(0, Math.floor(fx)));
      const row = Math.min(ROWS - 1, Math.max(0, Math.floor(fy)));
      const near = Math.hypot(fx - (col + 0.5), fy - (row + 0.5)) <= DRAG_HIT_RADIUS;
      const target = near ? row * COLS + col : cell;
      while (cell !== target) {
        const dr = Math.sign(Math.floor(target / COLS) - Math.floor(cell / COLS));
        const dc = Math.sign((target % COLS) - (cell % COLS));
        const to = cell + dr * COLS + dc;
        next = swap(next, cell, to);
        cell = to;
      }
      if (cell !== current.cell) {
        changeBoard(next);
        playSwap();
        if (!movedRef.current) {
          movedRef.current = true;
          setMoved(true);
        }
      }
      changeHeld({ cell, x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) });
    },
    [changeBoard, changeHeld],
  );

  return {
    board,
    phase,
    held,
    moved,
    timeLeft,
    moveLeft,
    score,
    cleared,
    maxCombo,
    bonus,
    clearing,
    combo,
    popups,
    result,
    fallKey,
    grab,
    drag,
    release,
  };
}
