import { useCallback, useRef, useState } from "react";
import type { Direction, GameProps } from "@/app/play/[slug]/_games/types";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import { BIG_MERGE_VALUE } from "@/app/play/[slug]/_games/game2048/constants";
import { createInitialState, move } from "@/app/play/[slug]/_games/game2048/logic";
import { playGameOver, playMerge, playSlide, playWin } from "@/app/play/[slug]/_games/game2048/sounds";

// 盤面の状態と移動。外枠への通知（スコア・ゲーム終了）は移動を処理したその場で行う
export function useGame2048({ onScoreChange, onGameOver }: Pick<GameProps, "onScoreChange" | "onGameOver">) {
  const [state, setState] = useState(() => createInitialState());
  // キー連打でも直前の移動結果に続けて計算できるよう、最新の状態を ref でも持つ
  const stateRef = useRef(state);
  // 大きな合体で盤面を弾ませる（数を変えて、続けて起きても弾み直す）
  const [bump, setBump] = useState(0);

  const handleMove = useCallback(
    (direction: Direction) => {
      primeAudio();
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
      const merged = result.state.tiles.filter((tile) => tile.mergedFrom);
      if (merged.length > 0) {
        const largest = Math.max(...merged.map((tile) => tile.value));
        playMerge(largest, merged.length);
        if (largest >= BIG_MERGE_VALUE) setBump((prev) => prev + 1);
      } else {
        playSlide();
      }
      if (result.state.won && !current.won) {
        playWin();
      }
      if (result.gained > 0) {
        onScoreChange(result.state.score);
      }
      if (result.state.over) {
        playGameOver();
        onGameOver(result.state.score);
      }
    },
    [onScoreChange, onGameOver],
  );

  return { state, bump, move: handleMove };
}
