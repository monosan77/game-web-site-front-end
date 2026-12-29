"use client";

import { Play, Search, Timer } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { HURRY_SECONDS, MISS_PENALTY_SECONDS, TIME_LIMIT } from "@/app/play/[slug]/_games/oddOneOut/constants";
import type { Question, Tile } from "@/app/play/[slug]/_games/oddOneOut/logic";
import { PictureTile } from "@/app/play/[slug]/_games/oddOneOut/PictureTile";
import { useOddOneOut } from "@/app/play/[slug]/_games/oddOneOut/useOddOneOut";

// 始める前に見せる例
const EXAMPLE: Question = {
  size: 3,
  answer: 5,
  common: { kind: "picture", name: "cat", variant: 0 },
  odd: { kind: "picture", name: "cat", variant: 2 },
  key: "example",
};

export function OddOneOutGame(props: GameProps) {
  const { phase, view, level, timeLeft, countLeft, start, choose } = useOddOneOut(props);
  const { question } = view;
  const seconds = Math.ceil(timeLeft / 1000);
  const hurry = phase === "playing" && seconds <= HURRY_SECONDS;

  return (
    // 盤が画面の高さに収まるよう幅を絞り、スマホは幅いっぱいに使う。横向きのスマホなど高さの低い画面では、残り時間を盤の左に置く
    <div className="mx-auto flex w-full max-w-[max(260px,calc(100dvh_-_18rem))] flex-col gap-2.5 select-none pointer-coarse:max-sm:max-w-none short:max-w-[max(240px,calc(100dvh_-_13rem))] short:gap-1.5 short:landscape:max-w-[calc(100dvh_-_2rem)] short:landscape:flex-row short:landscape:items-start short:landscape:justify-center">
      {/* 残り時間・見つけた数・レベル */}
      <div className="flex w-full items-center gap-2 rounded-2xl bg-card px-3 py-2 shadow-sm ring-1 ring-slate-200 short:py-1 short:landscape:w-28 short:landscape:shrink-0 short:landscape:flex-wrap short:landscape:py-2">
        <Timer size={18} className={cn("shrink-0", hurry ? "text-rose-500" : "text-orange-600")} />
        <span className={cn("w-7 shrink-0 text-lg font-black tabular-nums", hurry && "text-rose-500")}>{seconds}</span>
        <span
          className="relative h-2 flex-1 rounded-full bg-slate-200 short:landscape:order-last short:landscape:basis-full"
          role="img"
          aria-label="残り時間"
        >
          <span
            className={cn("block h-full rounded-full", hurry ? "bg-rose-500" : "bg-orange-400")}
            style={{ width: `${(timeLeft / (TIME_LIMIT * 1000)) * 100}%` }}
          />
          {view.misses > 0 && phase === "playing" && (
            <span
              key={view.misses}
              className="pointer-events-none absolute -top-2 right-0 animate-score-gain text-sm font-black whitespace-nowrap text-rose-600"
            >
              -{MISS_PENALTY_SECONDS}秒
            </span>
          )}
        </span>
        <span className="flex shrink-0 items-center gap-1 text-sm font-extrabold tabular-nums">
          <Search size={14} className="text-muted-foreground" />
          {view.found}
        </span>
        {/* レベルが上がると弾んで色が付く（盤の上に知らせを重ねると、その間マスを探せないため） */}
        <span
          key={level}
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-xs font-extrabold tabular-nums",
            level > 1
              ? "animate-result-pop bg-orange-600 text-white motion-reduce:animate-none"
              : "bg-orange-100 text-orange-700",
          )}
        >
          Lv.{level}
        </span>
      </div>

      <div
        data-phase={phase}
        className="@container relative aspect-square w-full short:landscape:max-w-[calc(100dvh_-_9.5rem)] overflow-hidden rounded-3xl bg-[linear-gradient(160deg,#ffedd5,#fdba74)] ring-1 ring-orange-300"
      >
        {phase === "countdown" ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <span
              key={Math.ceil(countLeft / 1000)}
              className="animate-result-pop text-7xl font-black text-orange-700 motion-reduce:animate-none"
            >
              {Math.max(1, Math.ceil(countLeft / 1000))}
            </span>
          </div>
        ) : phase === "ready" ? (
          <TileGrid key="example" question={EXAMPLE} />
        ) : (
          <TileGrid
            key={view.id}
            question={question}
            missed={view.missed}
            solved={view.solved}
            // 時間切れのときは、最後の問題の答えを見せる
            reveal={view.hinting || phase === "over"}
            // 一時停止の画面は透けるので、止めている間に探せないようにマスの中を隠す
            hidden={props.paused}
            onChoose={phase === "playing" ? choose : undefined}
          />
        )}

        {phase === "ready" && (
          <div className="absolute inset-0 z-20 flex items-end justify-center bg-orange-950/35 p-4">
            <div className="flex w-full max-w-xs flex-col items-center gap-2.5 rounded-3xl bg-background px-5 py-4 text-center shadow-2xl short:py-3">
              <span className="text-lg font-extrabold">1つだけ違うものを探そう</span>
              <span className="text-sm text-muted-foreground">
                {TIME_LIMIT}秒でいくつ見つけられる？ まちがえると{MISS_PENALTY_SECONDS}秒減ります
              </span>
              <Button type="button" size="lg" className="w-full" onClick={start}>
                <Play className="size-4 fill-current" />
                スタート
              </Button>
            </div>
          </div>
        )}

        {phase === "over" && (
          <div
            aria-live="polite"
            className="absolute inset-0 z-20 flex items-center justify-center bg-orange-950/35 p-4"
          >
            <div className="flex animate-result-pop flex-col items-center gap-1.5 rounded-3xl bg-background px-7 py-5 text-center whitespace-nowrap shadow-2xl short:px-5 short:py-3 motion-reduce:animate-none">
              <span className="text-2xl font-extrabold text-primary">タイムアップ！</span>
              <span className="flex gap-3 text-sm font-bold tabular-nums">
                <span className="text-emerald-600">見つけた {view.found}</span>
                <span className="text-rose-500">まちがい {view.misses}</span>
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">レベル {level}</span>
              <span className="text-xl font-extrabold tabular-nums">{view.score.toLocaleString()} 点</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

type TileGridProps = {
  question: Question;
  missed?: number[];
  solved?: boolean;
  reveal?: boolean;
  hidden?: boolean;
  onChoose?: (cell: number) => void;
};

function TileGrid({ question, missed = [], solved, reveal, hidden, onChoose }: TileGridProps) {
  const { size, answer, common, odd } = question;
  return (
    <div
      role="group"
      aria-label="1つだけ違うものを探すマス目"
      data-testid="odd-tiles"
      // iPhone の Safari は、aspect-square の要素の中で height: 100% を余白ごと計算し、下がはみ出す。
      // 上下左右の位置で大きさを決める
      className="absolute inset-2 grid touch-manipulation [-webkit-touch-callout:none]"
      style={{
        gridTemplateColumns: `repeat(${size}, 1fr)`,
        gridTemplateRows: `repeat(${size}, 1fr)`,
        gap: `${6 / size}cqw`,
        fontSize: `${60 / size}cqw`,
      }}
    >
      {Array.from({ length: size * size }, (_, cell) => {
        const tile = cell === answer ? odd : common;
        const found = solved && cell === answer;
        const wrong = missed.includes(cell);
        return (
          <button
            key={cell}
            type="button"
            disabled={!onChoose}
            aria-label={`${Math.floor(cell / size) + 1}行${(cell % size) + 1}列${tile.kind === "text" && !hidden ? ` ${tile.text}` : ""}`}
            // 押した瞬間に反応する（クリックより速い）。クリックはキーボードで押したときだけ受け取る
            onPointerDown={(event) => {
              if (event.isPrimary && event.button === 0) onChoose?.(cell);
            }}
            onClick={(event) => {
              if (event.detail === 0) onChoose?.(cell);
            }}
            // マウスで押したあとにフォーカスが残ると、一時停止の P キーが効かなくなるため
            onMouseDown={(event) => event.preventDefault()}
            className={cn(
              "flex min-h-0 min-w-0 items-center justify-center overflow-hidden rounded-[18%] bg-white leading-none font-bold whitespace-nowrap text-slate-800 shadow-sm transition-transform duration-100",
              found && "z-10 scale-110 bg-emerald-100 ring-4 ring-emerald-500",
              wrong && "animate-shake bg-rose-100 opacity-50 ring-2 ring-rose-400 motion-reduce:animate-none",
              reveal &&
                !solved &&
                cell === answer &&
                "z-10 animate-[shake_500ms_ease-in-out_infinite_alternate] ring-4 ring-amber-400 motion-reduce:animate-none",
            )}
          >
            {!hidden && <TileFace tile={tile} />}
          </button>
        );
      })}
    </div>
  );
}

function TileFace({ tile }: { tile: Tile }) {
  if (tile.kind === "text")
    return tile.text.length > 1 ? <span className="text-[0.75em]">{tile.text}</span> : tile.text;
  if (tile.kind === "picture") return <PictureTile name={tile.name} variant={tile.variant} />;
  return <span className="size-full" style={{ backgroundColor: tile.color }} />;
}
