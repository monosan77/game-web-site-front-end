import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { GEM_STYLES, RAINBOW_BACKGROUND } from "@/app/play/[slug]/_games/jewelMatch/constants";
import type { Gem } from "@/app/play/[slug]/_games/jewelMatch/logic";

// 1マスの大きさ（盤面の内側に対する割合）。--cells（マス数）と --gap（マスの間隔）は盤面の要素で指定する
export const CELL_SIZE = "calc((100% - (var(--cells) - 1) * var(--gap)) / var(--cells))";

// 盤面の上での位置（マス単位）。外側の要素で位置を受け持ち、移動は transform の transition で動かす
export function cellTransform(row: number, col: number): string {
  return `translate(calc(${col} * (100% + var(--gap))), calc(${row} * (100% + var(--gap))))`;
}

type GemViewProps = {
  gem: Gem;
  row: number;
  col: number;
  selected?: boolean;
  // 補充されて上から落ちてくるマス数
  drop?: number;
  // 特殊な宝石ができた瞬間（弾ませる）
  created?: boolean;
  // 消えている途中
  clearing?: boolean;
  dimmed?: boolean;
};

// 宝石の面の色。color-mix で明るい色・暗い色を作り、上から光が当たったカットの面に見せる
function facetBackground(color: string, angle: number): string {
  return `linear-gradient(${angle}deg, color-mix(in oklab, ${color} 55%, white) 0%, ${color} 48%, color-mix(in oklab, ${color} 62%, black) 100%)`;
}

// 宝石の見た目。外側の面と、内側の小さな面（テーブル）に逆向きの明暗を付け、光の反射を重ねる。
// 特殊な宝石は光らせ、目印を大きくして、ふつうの宝石とひと目で見分けられるようにする
export function GemBody({ gem }: { gem: Gem }) {
  if (gem.special === "rainbow") {
    return (
      <div
        className="relative size-[88%] animate-special-glow rounded-full motion-reduce:animate-none"
        style={{ background: RAINBOW_BACKGROUND }}
      >
        <div className="absolute inset-0 animate-spin-slow rounded-full bg-[conic-gradient(transparent_0deg,rgba(255,255,255,0.8)_40deg,transparent_80deg)] motion-reduce:animate-none" />
        <div className="absolute inset-[30%] rounded-full bg-white/95" />
      </div>
    );
  }
  const style = GEM_STYLES[gem.color];
  const special = gem.special !== "none";
  return (
    <div
      className={cn("relative size-[88%]", special && "animate-special-glow motion-reduce:animate-none")}
      // 図形で切り抜くと box-shadow が消えるため、影は drop-shadow で付ける（特殊な宝石は animate-special-glow が光を付ける）
      style={special ? undefined : { filter: "drop-shadow(0 3px 3px rgba(0,0,0,0.45))" }}
    >
      <div
        className="absolute inset-0"
        style={{ clipPath: style.shape, background: facetBackground(style.color, 160) }}
      >
        <div
          className="absolute inset-[24%] opacity-90"
          style={{ clipPath: style.shape, background: facetBackground(style.color, 340) }}
        />
        <div className="absolute top-[16%] left-[24%] h-[16%] w-[30%] -rotate-[24deg] rounded-full bg-white/75 blur-[1px]" />
        {gem.special === "line" && (
          <>
            <div className="absolute inset-x-0 top-1/2 h-[26%] -translate-y-1/2 bg-white shadow-[0_0_0_1.5px_rgba(15,23,42,0.35)]" />
            <div className="absolute inset-y-0 left-1/2 w-[26%] -translate-x-1/2 bg-white shadow-[0_0_0_1.5px_rgba(15,23,42,0.35)]" />
          </>
        )}
        {gem.special === "bomb" && (
          <div className="absolute inset-[22%] rounded-full bg-slate-900 ring-[3px] ring-white">
            <div className="absolute top-[18%] left-[22%] size-[28%] rounded-full bg-white/70" />
          </div>
        )}
      </div>
    </div>
  );
}

export function GemView({ gem, row, col, selected, drop, created, clearing, dimmed }: GemViewProps) {
  return (
    <div
      className={cn(
        "absolute top-0 left-0 flex items-center justify-center transition-transform duration-[180ms] ease-out motion-reduce:transition-none",
        selected && "z-10",
      )}
      style={{ width: CELL_SIZE, height: CELL_SIZE, transform: cellTransform(row, col) }}
    >
      <div
        className={cn(
          "flex size-full items-center justify-center rounded-lg transition-[scale,background-color] duration-150",
          selected && "scale-110 bg-white/25 ring-3 ring-amber-300",
          drop && "animate-gem-drop motion-reduce:animate-none",
          created && "animate-tile-pop motion-reduce:animate-none",
          clearing && "animate-gem-pop",
          dimmed && "opacity-40 grayscale",
        )}
        style={drop ? ({ "--drop": drop } as CSSProperties) : undefined}
      >
        <GemBody gem={gem} />
      </div>
    </div>
  );
}
