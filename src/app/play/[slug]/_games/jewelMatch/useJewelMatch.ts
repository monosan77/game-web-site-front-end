import { useCallback, useEffect, useRef, useState } from "react";
import type { Direction, GameProps } from "@/app/play/[slug]/_games/types";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  CLEAR_MS,
  COMBO_LABELS,
  FALL_MS,
  FEVER_GAUGE_MAX,
  FEVER_SCORE_MULTIPLIER,
  FEVER_SECONDS,
  FEVER_SPAWN_SPECIAL_RATE,
  GEM_STYLES,
  IMPACT_MS,
  RESHUFFLE_MS,
  SPARKS_PER_GEM,
  SPECIAL_LABELS,
  SWAP_MS,
  TIME_BONUS_PER_SPECIAL,
  TIME_LIMIT,
  TIME_WARNING,
} from "@/app/play/[slug]/_games/jewelMatch/constants";
import {
  BOARD_SIZE,
  SPAWN_SPECIAL_RATE,
  createInitialState,
  isAdjacent,
  trySwap,
  type ActivatedGem,
  type Board,
  type Cell,
  type PlacedGem,
} from "@/app/play/[slug]/_games/jewelMatch/logic";
import {
  playBomb,
  playClear,
  playFever,
  playInvalid,
  playLine,
  playRainbow,
  playSpecialCreated,
  playSwap,
  playTimeUp,
  playWarning,
} from "@/app/play/[slug]/_games/jewelMatch/sounds";

// ready: 最初の入れ替え待ち / idle: 入れ替えを受け付ける / animating: 演出の再生中 / over: 終了
export type JewelPhase = "ready" | "idle" | "animating" | "over";

// 効果の範囲を光らせる演出（マスの範囲。両端を含む）
export type Flash = { id: number; rows: [number, number]; cols: [number, number]; round: boolean };
// 得点などの浮き上がる文字（row, col はマス単位。小数可）
export type Popup = { id: number; row: number; col: number; text: string; big: boolean };
// 消えた宝石から広がる輪と、飛び散る粒（sx, sy は粒の大きさに対する飛ぶ先の割合）
export type Burst = { id: number; row: number; col: number; color: string; sparks: { sx: number; sy: number }[] };
// 盤面の揺れ: bump は弾む（連鎖・ライン）、shake は揺れる（ボム・レインボー・組み合わせ）
export type Impact = "bump" | "shake";

function burstFor({ row, col, gem }: PlacedGem): Omit<Burst, "id"> {
  const color = gem.special === "rainbow" ? "#ffffff" : GEM_STYLES[gem.color].color;
  const sparks = Array.from({ length: SPARKS_PER_GEM }, (_, i) => {
    const angle = (i / SPARKS_PER_GEM) * Math.PI * 2 + Math.random() * 0.8;
    const distance = 320 + Math.random() * 260;
    return { sx: Math.cos(angle) * distance, sy: Math.sin(angle) * distance };
  });
  return { row, col, color, sparks };
}

const DIRECTION_OFFSETS: Record<Direction, Cell> = {
  up: { row: -1, col: 0 },
  down: { row: 1, col: 0 },
  left: { row: 0, col: -1 },
  right: { row: 0, col: 1 },
};

const TRANSIENT_MS = 800;
const TIMER_TICK_MS = 100;
const LAST = BOARD_SIZE - 1;

// 発動した効果を、光らせる範囲に変換する
function flashesFor(activated: ActivatedGem): Omit<Flash, "id">[] {
  const { row, col } = activated;
  const all: [number, number] = [0, LAST];
  const around = (n: number, r: number): [number, number] => [Math.max(0, n - r), Math.min(LAST, n + r)];
  switch (activated.effect) {
    case "line":
      return [
        { rows: [row, row], cols: all, round: false },
        { rows: all, cols: [col, col], round: false },
      ];
    case "bomb":
      return [{ rows: around(row, 1), cols: around(col, 1), round: true }];
    case "bigBomb":
      return [{ rows: around(row, 2), cols: around(col, 2), round: true }];
    case "bigCross":
      return [
        { rows: around(row, 1), cols: all, round: false },
        { rows: all, cols: around(col, 1), round: false },
      ];
    case "rainbow":
      return [{ rows: all, cols: all, round: false }];
  }
}

export function useJewelMatch({ onScoreChange, onGameOver, paused }: GameProps) {
  // SSR しないコンポーネント（_games/registry.ts）なので、初期値で乱数を使える
  const [initial] = useState(() => createInitialState());
  const [board, setBoard] = useState<Board>(initial.board);
  const boardRef = useRef(initial.board);
  const nextIdRef = useRef(initial.nextId);

  const [phase, setPhase] = useState<JewelPhase>("ready");
  const phaseRef = useRef<JewelPhase>("ready");
  const [selected, setSelected] = useState<Cell | null>(null);
  const selectedRef = useRef<Cell | null>(null);

  // 演出
  const [clearing, setClearing] = useState<PlacedGem[]>([]);
  const [drops, setDrops] = useState<Record<number, number>>({});
  const [createdIds, setCreatedIds] = useState<Set<number>>(new Set());
  const [flashes, setFlashes] = useState<Flash[]>([]);
  const [popups, setPopups] = useState<Popup[]>([]);
  const [reshuffling, setReshuffling] = useState(false);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [impact, setImpact] = useState<Impact | null>(null);
  const impactTimerRef = useRef(0);
  const transientIdRef = useRef(0);

  // 残り時間（ms）
  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT * 1000);
  const timeLeftRef = useRef(TIME_LIMIT * 1000);
  const timeUpRef = useRef(false);
  const warnedRef = useRef<number | null>(null);
  const scoreRef = useRef(0);

  // フィーバー: ゲージ（消した宝石の数）と、フィーバーの残り時間（ms。0 ならフィーバーではない）
  const [feverGauge, setFeverGauge] = useState(0);
  const feverGaugeRef = useRef(0);
  const [feverLeft, setFeverLeft] = useState(0);
  const feverLeftRef = useRef(0);

  // 最新の props を、タイマーや演出の非同期処理から参照する
  const pausedRef = useRef(paused);
  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    pausedRef.current = paused;
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [paused, onScoreChange, onGameOver]);

  // リスタートでコンポーネントが作り直されたら、再生中の演出を止める
  const aliveRef = useRef(true);
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const changePhase = useCallback((next: JewelPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const changeSelected = useCallback((cell: Cell | null) => {
    selectedRef.current = cell;
    setSelected(cell);
  }, []);

  const finish = useCallback(() => {
    if (phaseRef.current === "over") return;
    changePhase("over");
    changeSelected(null);
    feverLeftRef.current = 0;
    setFeverLeft(0);
    playTimeUp();
    callbacksRef.current.onGameOver(scoreRef.current);
  }, [changePhase, changeSelected]);

  // 制限時間とフィーバーの残り時間。始まってから（最初の入れ替え以降）、一時停止中以外に減らす。
  // 時間切れのときに演出の再生中なら、連鎖が終わってから終了する
  useEffect(() => {
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = now - last;
      last = now;
      const running = phaseRef.current === "idle" || phaseRef.current === "animating";
      if (!running || pausedRef.current || timeUpRef.current) return;
      if (feverLeftRef.current > 0) {
        feverLeftRef.current = Math.max(0, feverLeftRef.current - delta);
        setFeverLeft(feverLeftRef.current);
      }
      timeLeftRef.current = Math.max(0, timeLeftRef.current - delta);
      setTimeLeft(timeLeftRef.current);
      const seconds = Math.ceil(timeLeftRef.current / 1000);
      if (seconds > 0 && seconds <= TIME_WARNING && warnedRef.current !== seconds) {
        warnedRef.current = seconds;
        playWarning();
      }
      if (timeLeftRef.current === 0) {
        timeUpRef.current = true;
        if (phaseRef.current === "idle") finish();
      }
    }, TIMER_TICK_MS);
    return () => window.clearInterval(timer);
  }, [finish]);

  // 少しの間だけ表示する演出（光・文字）を足し、時間が経ったら消す
  const addFlashes = useCallback((items: Omit<Flash, "id">[]) => {
    const added = items.map((item) => ({ ...item, id: ++transientIdRef.current }));
    setFlashes((prev) => [...prev, ...added]);
    window.setTimeout(() => {
      if (aliveRef.current) setFlashes((prev) => prev.filter((f) => !added.includes(f)));
    }, TRANSIENT_MS);
  }, []);
  const addPopups = useCallback((items: Omit<Popup, "id">[]) => {
    const added = items.map((item) => ({ ...item, id: ++transientIdRef.current }));
    setPopups((prev) => [...prev, ...added]);
    window.setTimeout(() => {
      if (aliveRef.current) setPopups((prev) => prev.filter((p) => !added.includes(p)));
    }, TRANSIENT_MS);
  }, []);

  const addBursts = useCallback((gems: PlacedGem[]) => {
    const added = gems.map((gem) => ({ ...burstFor(gem), id: ++transientIdRef.current }));
    setBursts((prev) => [...prev, ...added]);
    window.setTimeout(() => {
      if (aliveRef.current) setBursts((prev) => prev.filter((b) => !added.includes(b)));
    }, TRANSIENT_MS);
  }, []);

  // 盤面を揺らす。揺れている間に次が来たら、強いほう（shake）を優先して出し直す
  const shakeBoard = useCallback((kind: Impact) => {
    window.clearTimeout(impactTimerRef.current);
    setImpact((prev) => (prev === "shake" ? "shake" : kind));
    impactTimerRef.current = window.setTimeout(() => {
      if (aliveRef.current) setImpact(null);
    }, IMPACT_MS);
  }, []);

  // 演出の待ち時間。待っている間にリスタートなどでコンポーネントがなくなったら false
  const wait = useCallback(
    (ms: number) => new Promise<boolean>((resolve) => window.setTimeout(() => resolve(aliveRef.current), ms)),
    [],
  );

  // 消した数をフィーバーのゲージに足し、満タンになったらフィーバーを始める
  const chargeFever = useCallback(
    (count: number) => {
      if (feverLeftRef.current > 0) return;
      feverGaugeRef.current = Math.min(FEVER_GAUGE_MAX, feverGaugeRef.current + count);
      if (feverGaugeRef.current >= FEVER_GAUGE_MAX) {
        feverGaugeRef.current = 0;
        feverLeftRef.current = FEVER_SECONDS * 1000;
        setFeverLeft(feverLeftRef.current);
        addPopups([{ row: BOARD_SIZE / 2 - 0.5, col: BOARD_SIZE / 2 - 0.5, text: "FEVER!!", big: true }]);
        playFever();
      }
      setFeverGauge(feverGaugeRef.current);
    },
    [addPopups],
  );

  const attemptSwap = useCallback(
    async (a: Cell, b: Cell) => {
      const current = phaseRef.current;
      if (pausedRef.current || (current !== "idle" && current !== "ready")) return;
      changeSelected(null);
      const fever = feverLeftRef.current > 0;
      const result = trySwap(boardRef.current, nextIdRef.current, a, b, Math.random, {
        spawnSpecialRate: fever ? FEVER_SPAWN_SPECIAL_RATE : SPAWN_SPECIAL_RATE,
      });
      if (!result.valid && !isAdjacent(a, b)) return;
      changePhase("animating");
      playSwap();

      // そろわない入れ替えは、入れ替えてから元に戻す
      if (!result.valid) {
        playInvalid();
        setBoard(result.swapped);
        if (!(await wait(SWAP_MS))) return;
        setBoard(boardRef.current);
        if (!(await wait(SWAP_MS))) return;
        changePhase(current === "ready" ? "ready" : "idle");
        if (timeUpRef.current) finish();
        return;
      }

      boardRef.current = result.board;
      nextIdRef.current = result.nextId;
      setBoard(result.swapped);
      if (result.combo) {
        addPopups([{ row: b.row - 0.6, col: b.col, text: COMBO_LABELS[result.combo], big: true }]);
      }
      if (!(await wait(SWAP_MS))) return;

      for (const step of result.steps) {
        // 消える
        setClearing(step.cleared);
        setCreatedIds(new Set(step.created.map((c) => c.gem.id)));
        setDrops({});
        setBoard(step.afterClear);
        addFlashes(step.activated.flatMap(flashesFor));
        addBursts(step.cleared);
        playClear(step.chain, step.cleared.length);
        if (step.created.length > 0) playSpecialCreated();
        const effects = new Set(step.activated.map((g) => g.effect));
        if (effects.has("line") || effects.has("bigCross")) playLine();
        if (effects.has("bomb") || effects.has("bigBomb")) playBomb();
        if (effects.has("rainbow")) playRainbow();
        if (effects.has("bomb") || effects.has("bigBomb") || effects.has("rainbow") || effects.has("bigCross")) {
          shakeBoard("shake");
        } else if (step.chain >= 2 || effects.size > 0) {
          shakeBoard("bump");
        }

        const multiplier = feverLeftRef.current > 0 ? FEVER_SCORE_MULTIPLIER : 1;
        const gained = step.gained * multiplier;
        const centerRow = step.cleared.reduce((sum, c) => sum + c.row, 0) / step.cleared.length;
        const centerCol = step.cleared.reduce((sum, c) => sum + c.col, 0) / step.cleared.length;
        addPopups([
          {
            row: centerRow,
            col: centerCol,
            text: multiplier > 1 ? `+${gained} ×${multiplier}` : `+${gained}`,
            big: false,
          },
          ...(step.chain >= 2
            ? [{ row: BOARD_SIZE / 2 - 0.5, col: BOARD_SIZE / 2 - 0.5, text: `${step.chain} れんさ!`, big: true }]
            : []),
          // 特殊な宝石ができたら、その場所に名前と増えた時間を出す
          ...step.created.map((c) => ({
            row: c.row - 0.4,
            col: c.col,
            text: `${SPECIAL_LABELS[c.gem.special as keyof typeof SPECIAL_LABELS]} +${TIME_BONUS_PER_SPECIAL}秒`,
            big: false,
          })),
        ]);
        scoreRef.current += gained;
        callbacksRef.current.onScoreChange(scoreRef.current);
        if (step.created.length > 0 && !timeUpRef.current) {
          timeLeftRef.current += step.created.length * TIME_BONUS_PER_SPECIAL * 1000;
          setTimeLeft(timeLeftRef.current);
        }
        chargeFever(step.cleared.length);
        if (!(await wait(CLEAR_MS))) return;

        // 落ちる
        setClearing([]);
        setDrops(step.spawnDrops);
        setBoard(step.afterFall);
        if (!(await wait(FALL_MS))) return;
      }

      if (result.reshuffled) {
        setReshuffling(true);
        if (!(await wait(RESHUFFLE_MS))) return;
        setDrops({});
        setBoard(result.reshuffled);
        setReshuffling(false);
      }

      if (timeUpRef.current) {
        finish();
      } else {
        changePhase("idle");
      }
    },
    [changePhase, changeSelected, finish, wait, addFlashes, addPopups, addBursts, chargeFever, shakeBoard],
  );

  // タップ: 1つ目で選び、隣を選ぶと入れ替える（離れたマスなら選び直し、同じマスなら選択を外す）
  const handleTap = useCallback(
    (cell: Cell) => {
      primeAudio();
      const current = phaseRef.current;
      if (pausedRef.current || (current !== "idle" && current !== "ready")) return;
      const selectedCell = selectedRef.current;
      if (!selectedCell) {
        changeSelected(cell);
      } else if (selectedCell.row === cell.row && selectedCell.col === cell.col) {
        changeSelected(null);
      } else if (isAdjacent(selectedCell, cell)) {
        void attemptSwap(selectedCell, cell);
      } else {
        changeSelected(cell);
      }
    },
    [attemptSwap, changeSelected],
  );

  // スワイプ: 押したマスと、スワイプした方向の隣を入れ替える
  const handleSwipe = useCallback(
    (cell: Cell, direction: Direction) => {
      primeAudio();
      const offset = DIRECTION_OFFSETS[direction];
      const next = { row: cell.row + offset.row, col: cell.col + offset.col };
      if (next.row < 0 || next.col < 0 || next.row >= BOARD_SIZE || next.col >= BOARD_SIZE) return;
      void attemptSwap(cell, next);
    },
    [attemptSwap],
  );

  return {
    board,
    phase,
    selected,
    clearing,
    drops,
    createdIds,
    flashes,
    popups,
    reshuffling,
    bursts,
    impact,
    timeLeft,
    feverGauge,
    feverLeft,
    handleTap,
    handleSwipe,
  };
}
