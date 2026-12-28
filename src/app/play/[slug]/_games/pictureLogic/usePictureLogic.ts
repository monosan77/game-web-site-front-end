import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import type { GridCell } from "@/app/play/[slug]/_games/useGridPointer";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import { useStoredState } from "@/app/play/[slug]/_hooks/useStoredState";
import {
  CLEAR_DELAY_MS,
  RECENT_STORAGE_KEY,
  SIZE_STORAGE_KEY,
  SIZES,
  type SizeInfo,
} from "@/app/play/[slug]/_games/pictureLogic/constants";
import {
  CROSS,
  createMarks,
  createPuzzle,
  isSolved,
  paint,
  pickPicture,
  scoreFor,
  setCross,
  type Mark,
  type Puzzle,
  type Tool,
} from "@/app/play/[slug]/_games/pictureLogic/logic";
import { PICTURES } from "@/app/play/[slug]/_games/pictureLogic/pictures";
import { playClear, playCross, playLine, playMistake, playPaint } from "@/app/play/[slug]/_games/pictureLogic/sounds";

// select: 大きさを選ぶ / playing: 解いている / cleared: 完成した絵を見せている
export type PictureLogicPhase = "select" | "playing" | "cleared";

// なぞっている最中の1筆。指がぶれてもとなりの列を塗らないよう、最初に動いた向きの列だけを進む
type Stroke = {
  tool: Tool;
  start: GridCell;
  axis: "row" | "col" | null;
  // ×印を付けるなら true、消すなら false
  crossOn: boolean;
  // この1筆で塗ったマスの数（音の高さ）
  painted: number;
};

// 盤のうち、見せているところ。拡大していなければ null（row・col は左上のマス）
export type ZoomView = { row: number; col: number };

const TIMER_TICK_MS = 200;
const KEY_STEPS: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

export function usePictureLogic({ onScoreChange, onGameOver, paused }: GameProps) {
  const [storedSize, setStoredSize] = useStoredState(SIZE_STORAGE_KEY, SIZES[0].size);
  const [recent, setRecent] = useStoredState<Record<string, number[]>>(RECENT_STORAGE_KEY, {});
  const [phase, setPhase] = useState<PictureLogicPhase>("select");
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [marks, setMarks] = useState<Mark[]>([]);
  // なぞりの途中でも直前の結果に続けられるよう、最新の盤面を ref にも持つ
  const marksRef = useRef<Mark[]>([]);
  const [tool, setTool] = useState<Tool>("fill");
  // 今いるマス。行と列の数字を目立たせる
  const [cursor, setCursor] = useState<GridCell | null>(null);
  const [zoom, setZoom] = useState<ZoomView | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const mistakesRef = useRef(0);
  const [mistakeCell, setMistakeCell] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const elapsedRef = useRef(0);
  const [result, setResult] = useState<ReturnType<typeof scoreFor> | null>(null);
  const strokeRef = useRef<Stroke | null>(null);
  // 完成したあとは、画面が切り替わる前の操作も受け付けない
  const doneRef = useRef(false);

  const info: SizeInfo = SIZES.find((item) => item.size === (puzzle?.size ?? storedSize)) ?? SIZES[0];
  const canPlay = phase === "playing" && !paused;

  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [onScoreChange, onGameOver]);

  // 時計。盤が出たらすぐ進み、一時停止中は止まる
  useEffect(() => {
    if (!canPlay) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      elapsedRef.current += now - last;
      last = now;
      setElapsed(elapsedRef.current);
    }, TIMER_TICK_MS);
    return () => window.clearInterval(timer);
  }, [canPlay]);

  const timeoutRef = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    },
    [],
  );

  const start = useCallback(
    (size: number) => {
      if (phase !== "select" || paused) return;
      primeAudio();
      const pictures = PICTURES[size];
      const picked = pickPicture(pictures.length, recent[size] ?? []);
      const picture = pictures[picked.index];
      const next = createPuzzle(picture, picture.flip !== false && Math.random() < 0.5);
      setStoredSize(size);
      setRecent({ ...recent, [size]: picked.recent });
      setPuzzle(next);
      marksRef.current = createMarks(next);
      setMarks(marksRef.current);
      setPhase("playing");
    },
    [paused, phase, recent, setRecent, setStoredSize],
  );

  const changeMarks = useCallback((next: Mark[]) => {
    marksRef.current = next;
    setMarks(next);
  }, []);

  // 1マス塗る。塗り間違えたら false（なぞりをそこで止める）
  const paintCell = useCallback(
    (cell: number, step: number): boolean => {
      if (!puzzle || doneRef.current) return false;
      const painted = paint(puzzle, marksRef.current, cell);
      if (!painted) return true;
      changeMarks(painted.marks);
      if (painted.wrong) {
        mistakesRef.current += 1;
        setMistakes(mistakesRef.current);
        setMistakeCell(cell);
        playMistake();
        return false;
      }
      if (isSolved(puzzle, painted.marks)) {
        doneRef.current = true;
        const score = scoreFor(info, Math.floor(elapsedRef.current / 1000), mistakesRef.current);
        setResult(score);
        setCursor(null);
        setZoom(null);
        setPhase("cleared");
        playClear();
        callbacksRef.current.onScoreChange(score.total);
        timeoutRef.current = window.setTimeout(() => callbacksRef.current.onGameOver(score.total), CLEAR_DELAY_MS);
        return false;
      }
      playPaint(step);
      if (painted.lineDone) playLine();
      return true;
    },
    [changeMarks, info, puzzle],
  );

  const crossCell = useCallback(
    (cell: number, on: boolean) => {
      const next = setCross(marksRef.current, cell, on);
      if (!next) return;
      changeMarks(next);
      playCross();
    },
    [changeMarks],
  );

  // 今の1筆で、そのマスを塗る・×を付ける
  const applyStroke = (cell: GridCell) => {
    const stroke = strokeRef.current;
    if (!stroke || !puzzle) return;
    setCursor(cell);
    const index = cell.row * puzzle.size + cell.col;
    if (stroke.tool === "cross") {
      crossCell(index, stroke.crossOn);
    } else if (paintCell(index, stroke.painted)) {
      stroke.painted += 1;
    } else {
      strokeRef.current = null;
    }
  };

  const strokeStart = (cell: GridCell, secondary: boolean): boolean => {
    if (!canPlay || !puzzle) return false;
    primeAudio();
    const crossed = marksRef.current[cell.row * puzzle.size + cell.col] === CROSS;
    strokeRef.current = {
      tool: secondary ? "cross" : tool,
      start: cell,
      axis: null,
      crossOn: !crossed,
      painted: 0,
    };
    applyStroke(cell);
    return true;
  };

  const strokeEnter = (cell: GridCell) => {
    const stroke = strokeRef.current;
    if (!stroke || !canPlay) return;
    stroke.axis ??= cell.row === stroke.start.row ? "row" : "col";
    applyStroke(
      stroke.axis === "row" ? { row: stroke.start.row, col: cell.col } : { row: cell.row, col: stroke.start.col },
    );
  };

  const strokeEnd = () => {
    strokeRef.current = null;
    // スマホでは、指を離したときでないと音を鳴らせるようにならない
    primeAudio();
  };

  // キーボード: 矢印で動く・スペース / Enter で塗る・X で×
  useEffect(() => {
    if (!canPlay || !puzzle) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const { size } = puzzle;
      const step = KEY_STEPS[event.key];
      if (step) {
        event.preventDefault();
        const next = cursor
          ? { row: (cursor.row + step[0] + size) % size, col: (cursor.col + step[1] + size) % size }
          : { row: 0, col: 0 };
        setCursor(next);
        // 拡大中に見えていないマスへ動いたら、見えるところへずらす
        const span = info.zoomSpan;
        if (zoom && span) {
          const shift = (from: number, at: number) => (at < from ? 0 : at >= from + span ? size - span : from);
          setZoom({ row: shift(zoom.row, next.row), col: shift(zoom.col, next.col) });
        }
        return;
      }
      const painting = event.key === " " || event.key === "Enter";
      if (!painting && event.key.toLowerCase() !== "x") return;
      event.preventDefault();
      if (event.repeat || !cursor) return;
      primeAudio();
      const index = cursor.row * size + cursor.col;
      if (painting) paintCell(index, 0);
      else crossCell(index, marksRef.current[index] !== CROSS);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canPlay, crossCell, cursor, info, paintCell, puzzle, zoom]);

  return {
    phase,
    info,
    puzzle,
    marks,
    tool,
    setTool,
    cursor,
    setCursor,
    zoom,
    setZoom,
    mistakes,
    mistakeCell,
    elapsed,
    result,
    canPlay,
    start,
    strokeStart,
    strokeEnter,
    strokeEnd,
  };
}
