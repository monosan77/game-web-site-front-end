import { cn } from "@/lib/utils";
import { BIG_MERGE_VALUE, tileFontSize, tileStyle } from "@/app/play/[slug]/_games/game2048/constants";
import type { Tile } from "@/app/play/[slug]/_games/game2048/logic";

// 描画上の役割。merged は合体後のタイル、source はその下で移動先まで動いて隠れる合体元
export type TileKind = "static" | "new" | "merged" | "source";

type Tile2048Props = {
  tile: Tile;
  kind: TileKind;
};

const ANIMATIONS: Record<TileKind, string> = {
  static: "",
  new: "animate-tile-appear",
  merged: "animate-tile-pop",
  source: "",
};

// 外側の要素で位置（transform の移動）、内側の要素で拡大縮小のアニメーションを受け持つ（transform の衝突を避ける）
export function Tile2048({ tile, kind }: Tile2048Props) {
  return (
    <div
      className={cn(
        "absolute top-0 left-0 size-[calc((100%-3*var(--gap))/4)] transition-transform duration-100 ease-in-out motion-reduce:transition-none",
        kind === "merged" ? "z-10" : "z-0",
      )}
      style={{
        transform: `translate(calc(${tile.col} * (100% + var(--gap))), calc(${tile.row} * (100% + var(--gap))))`,
      }}
    >
      <div
        className={cn(
          "relative flex size-full items-center justify-center rounded-lg font-extrabold tabular-nums tracking-tight motion-reduce:animate-none",
          tileStyle(tile.value),
          ANIMATIONS[kind],
        )}
        style={{ fontSize: tileFontSize(tile.value) }}
      >
        {/* 上を明るく・下を暗くして、ぷっくりした立体に見せる */}
        <span className="pointer-events-none absolute inset-0 rounded-lg bg-gradient-to-b from-white/25 to-transparent to-50% shadow-[inset_0_-0.25rem_0_rgba(0,0,0,0.14)]" />
        <span className="relative drop-shadow-[0_1px_0_rgba(0,0,0,0.12)]">{tile.value}</span>
        {/* 合体した瞬間に広がる光の輪。大きな数字ほど金色で大きく */}
        {kind === "merged" && (
          <span
            className={cn(
              "pointer-events-none absolute inset-0 animate-dot-burst rounded-lg border-4 motion-reduce:hidden",
              tile.value >= BIG_MERGE_VALUE
                ? "border-amber-300 shadow-[0_0_16px_rgba(252,211,77,0.9)] [--burst:1.7]"
                : "border-white/80 [--burst:1.35]",
            )}
          />
        )}
      </div>
    </div>
  );
}
