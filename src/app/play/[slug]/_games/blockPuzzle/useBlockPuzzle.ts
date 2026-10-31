import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { GAME_OVER_DELAY_MS, SHARD_DISTANCE, SHARDS_PER_CELL } from "@/app/play/[slug]/_games/blockPuzzle/constants";
import { BOARD_SIZE, createInitialState, place, type PlaceResult } from "@/app/play/[slug]/_games/blockPuzzle/logic";
import { playAllClear, playClear, playGameOver, playPlace } from "@/app/play/[slug]/_games/blockPuzzle/sounds";

// 消えたマスから飛び散る破片。dx / dy はマスの大きさに対する倍率
export type Shard = { id: number; index: number; color: number; dx: number; dy: number; rot: number };

// 直前に置いた手の演出（置いたマスの弾み・消えたマス・破片・得点の表示）。key が変わるたびに再生する
export type MoveEffect = Omit<PlaceResult, "state"> & {
  key: number;
  shards: Shard[];
  // ライン消しの得点を出す位置（消えたマスの中心。盤面に対する 0〜1 の割合）
  center: { x: number; y: number } | null;
};

function makeShards(cleared: PlaceResult["clearedCells"]): Shard[] {
  return cleared.flatMap(({ index, color }) =>
    Array.from({ length: SHARDS_PER_CELL }, (_, i) => {
      const angle = Math.random() * Math.PI * 2;
      const distance = SHARD_DISTANCE * (0.5 + Math.random() * 0.5);
      return {
        id: index * SHARDS_PER_CELL + i,
        index,
        color,
        dx: Math.cos(angle) * distance,
        // 少し上に跳ねるように飛ばす
        dy: Math.sin(angle) * distance - 0.4,
        rot: (Math.random() - 0.5) * 540,
      };
    }),
  );
}

function clearCenter(cleared: PlaceResult["clearedCells"]) {
  if (cleared.length === 0) {
    return null;
  }
  const sum = cleared.reduce(
    (acc, { index }) => ({ x: acc.x + (index % BOARD_SIZE) + 0.5, y: acc.y + Math.floor(index / BOARD_SIZE) + 0.5 }),
    { x: 0, y: 0 },
  );
  return { x: sum.x / cleared.length / BOARD_SIZE, y: sum.y / cleared.length / BOARD_SIZE };
}

// 盤面の状態とピースを置く操作。外枠への通知（スコア・ゲーム終了）は置いたその場で行う
export function useBlockPuzzle({ onScoreChange, onGameOver }: Pick<GameProps, "onScoreChange" | "onGameOver">) {
  const [state, setState] = useState(() => createInitialState());
  // 素早く続けて置いても、直前の結果に続けて計算できるよう最新の状態を ref でも持つ
  const stateRef = useRef(state);
  const [effect, setEffect] = useState<MoveEffect | null>(null);
  // 2ライン以上を同時に消した回数（盤面をふくらませる演出を、そのたびに再生し直す）
  const [bump, setBump] = useState(0);
  const gameOverTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (gameOverTimerRef.current !== null) {
        window.clearTimeout(gameOverTimerRef.current);
      }
    },
    [],
  );

  // 置けたら true
  const placePiece = useCallback(
    (handIndex: number, row: number, col: number): boolean => {
      const result = place(stateRef.current, handIndex, row, col);
      if (!result) {
        return false;
      }
      const { state: next, ...rest } = result;
      stateRef.current = next;
      setState(next);
      setEffect((prev) => ({
        ...rest,
        key: (prev?.key ?? 0) + 1,
        shards: makeShards(rest.clearedCells),
        center: clearCenter(rest.clearedCells),
      }));
      if (rest.lines >= 2) {
        setBump((prev) => prev + 1);
      }

      playPlace();
      if (rest.lines > 0) {
        playClear(rest.lines, rest.combo);
      }
      if (rest.allClear) {
        playAllClear();
      }

      onScoreChange(next.score);
      if (next.over) {
        playGameOver();
        // 置ける場所がなくなった最後の盤面を少し見せてから終える
        gameOverTimerRef.current = window.setTimeout(() => {
          gameOverTimerRef.current = null;
          onGameOver(next.score);
        }, GAME_OVER_DELAY_MS);
      }
      return true;
    },
    [onScoreChange, onGameOver],
  );

  return { state, effect, bump, placePiece };
}
