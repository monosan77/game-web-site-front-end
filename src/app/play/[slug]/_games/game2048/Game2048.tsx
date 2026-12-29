"use client";

import { useEffect, useRef } from "react";
import { PartyPopper } from "lucide-react";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import { Confetti } from "@/app/play/[slug]/_games/Confetti";
import { WIN_CONFETTI_COUNT } from "@/app/play/[slug]/_games/game2048/constants";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { Tile2048, type TileKind } from "@/app/play/[slug]/_games/game2048/Tile2048";
import { BOARD_SIZE, WINNING_VALUE, type Tile } from "@/app/play/[slug]/_games/game2048/logic";
import { useGame2048 } from "@/app/play/[slug]/_games/game2048/useGame2048";
import { useKeyboardDirection, useSwipeDirection } from "@/app/play/[slug]/_games/useDirectionControls";

const CELL_COUNT = BOARD_SIZE * BOARD_SIZE;

// 合体したタイルは、合体元の2枚（移動先まで動く）と合体後のタイル（遅れて弾む）に分けて描画する。
// ID 順に並べて既存の要素の並び順を変えないようにし、移動の transition が途切れないようにする
type RenderedTile = { tile: Tile; kind: TileKind };

function renderedTiles(tiles: Tile[]): RenderedTile[] {
  return tiles
    .flatMap((tile): RenderedTile[] => {
      if (!tile.mergedFrom) {
        return [{ tile, kind: tile.isNew ? "new" : "static" }];
      }
      const [first, second] = tile.mergedFrom;
      return [
        { tile: first, kind: "source" },
        { tile: second, kind: "source" },
        { tile, kind: "merged" },
      ];
    })
    .sort((a, b) => a.tile.id - b.tile.id);
}

export function Game2048(props: GameProps) {
  const { state, bump, move } = useGame2048(props);
  useKeyboardDirection(move);
  const swipeHandlers = useSwipeDirection(move);
  const boardRef = useRef<HTMLDivElement>(null);

  // 大きな合体で盤面を弾ませる。タイルを作り直さないよう、クラスではなく Web Animations で動かす
  useEffect(() => {
    const board = boardRef.current;
    if (!bump || !board || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    board.animate([{ transform: "scale(1)" }, { transform: "scale(1.03)" }, { transform: "scale(1)" }], {
      duration: 260,
      easing: "ease-out",
    });
  }, [bump]);

  return (
    <div className="flex w-full flex-col items-center gap-3">
      {state.won && (
        <p className="flex items-center gap-1.5 rounded-full bg-amber-100 px-4 py-1.5 text-sm font-bold text-amber-700">
          <PartyPopper size={16} />
          {WINNING_VALUE} 達成！このまま続けてハイスコアを狙おう
        </p>
      )}

      <div
        role="application"
        aria-label={`2048 の盤面（スコア ${state.score}）`}
        ref={boardRef}
        className="relative aspect-square w-full cursor-grab touch-none overflow-hidden rounded-2xl bg-gradient-to-b from-slate-700 to-slate-800 shadow-[inset_0_2px_8px_rgba(0,0,0,0.35)] select-none [--gap:0.5rem] active:cursor-grabbing sm:[--gap:0.75rem]"
        {...swipeHandlers}
        // スマホでは指を離したときでないと音を鳴らせるようにならないので、押したときと離したときの両方で呼ぶ
        onPointerDown={(event) => {
          primeAudio();
          swipeHandlers.onPointerDown(event);
        }}
        onPointerUp={() => {
          primeAudio();
          swipeHandlers.onPointerUp();
        }}
      >
        {/* iPhone の Safari は、aspect-square の要素の中で height: 100% を余白ごと計算し、下がはみ出す。
            上下左右の位置で大きさを決める */}
        <div className="absolute inset-(--gap) grid grid-cols-4 grid-rows-4 gap-(--gap)">
          {Array.from({ length: CELL_COUNT }, (_, index) => (
            <div key={index} className="rounded-lg bg-slate-600/60 shadow-[inset_0_2px_4px_rgba(0,0,0,0.25)]" />
          ))}
        </div>

        <div className="@container absolute inset-(--gap)">
          {renderedTiles(state.tiles).map(({ tile, kind }) => (
            <Tile2048 key={tile.id} tile={tile} kind={kind} />
          ))}
        </div>
        {state.won && <Confetti count={WIN_CONFETTI_COUNT} />}
      </div>
    </div>
  );
}
