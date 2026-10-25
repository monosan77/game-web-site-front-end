import { useCallback, useRef, useState } from "react";
import type { Direction, GameProps } from "@/app/play/[slug]/_games/types";
import { createInitialState, move } from "@/app/play/[slug]/_games/game2048/logic";

// 盤面の状態と移動。外枠への通知（スコア・ゲーム終了）は移動を処理したその場で行う
export function useGame2048({ onScoreChange, onGameOver }: Pick<GameProps, "onScoreChange" | "onGameOver">) {
  const [state, setState] = useState(() => createInitialState());
  // キー連打でも直前の移動結果に続けて計算できるよう、最新の状態を ref でも持つ
  const stateRef = useRef(state);

  const handleMove = useCallback(
    (direction: Direction) => {
      const current = stateRef.current;
      if (current.over) {
        return;
      }
      const result = move(current, direction);
      if (!result.moved) {
        return;
      }
      stateRef.current = result.state;
      setState(result.state);
      if (result.gained > 0) {
        onScoreChange(result.state.score);
      }
      if (result.state.over) {
        onGameOver(result.state.score);
      }
    },
    [onScoreChange, onGameOver],
  );

  return { state, move: handleMove };
}
