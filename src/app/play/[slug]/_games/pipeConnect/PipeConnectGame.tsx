"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { Droplets, FastForward, Flag, Timer } from "lucide-react";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { COLORS, COLS, COUNTDOWN_WARNING, CROSS_BONUS, ROWS } from "@/app/play/[slug]/_games/pipeConnect/constants";
import {
  colOf,
  neighbor,
  rowOf,
  type Dir,
  type Kind,
  type Pipe,
  type Port,
  type Segment,
} from "@/app/play/[slug]/_games/pipeConnect/logic";
import { usePipeConnect } from "@/app/play/[slug]/_games/pipeConnect/usePipeConnect";

// 漏れてから「水が漏れた！」を重ねるまで（ms）
const OVER_CARD_DELAY_MS = 800;

// 盤面のまわりの余白（マス）。入口と出口の管をここに描く
const MARGIN = 0.62;
const VIEW = COLS + MARGIN * 2;
const VIEW_H = ROWS + MARGIN * 2;

// マスの辺の真ん中（盤面の座標）
function edgePoint(cell: number, side: Dir, out = 0): [number, number] {
  const cx = colOf(cell) + 0.5;
  const cy = rowOf(cell) + 0.5;
  const d = 0.5 + out;
  if (side === 0) return [cx, cy - d];
  if (side === 1) return [cx + d, cy];
  if (side === 2) return [cx, cy + d];
  return [cx - d, cy];
}

// 回す前（turns が 0）の管の形。曲がりは上から右へ
function pipePath(kind: Kind, col: number, row: number): string {
  const cx = col + 0.5;
  const cy = row + 0.5;
  if (kind === "straight") return `M ${cx} ${row} L ${cx} ${row + 1}`;
  if (kind === "corner") return `M ${cx} ${row} Q ${cx} ${cy} ${col + 1} ${cy}`;
  return `M ${cx} ${row} L ${cx} ${row + 1} M ${col} ${cy} L ${col + 1} ${cy}`;
}

// 管のつなぎ目の帯（回す前の口ごと）
const BASE_SIDES: Record<Kind, Dir[]> = { straight: [0, 2], corner: [0, 1], cross: [0, 1, 2, 3] };
function flangePath(kind: Kind, col: number, row: number): string {
  const cx = col + 0.5;
  const cy = row + 0.5;
  const w = 0.25;
  return BASE_SIDES[kind]
    .map((side) => {
      if (side === 0) return `M ${cx - w} ${row + 0.06} L ${cx + w} ${row + 0.06}`;
      if (side === 1) return `M ${col + 0.94} ${cy - w} L ${col + 0.94} ${cy + w}`;
      if (side === 2) return `M ${cx - w} ${row + 0.94} L ${cx + w} ${row + 0.94}`;
      return `M ${col + 0.06} ${cy - w} L ${col + 0.06} ${cy + w}`;
    })
    .join(" ");
}

// 水の通り道（入った辺から出る辺へ。曲がるときは真ん中を通る曲線）
function waterPath({ cell, from, to }: Segment): string {
  const [x1, y1] = edgePoint(cell, from);
  const [x2, y2] = edgePoint(cell, to);
  const cx = colOf(cell) + 0.5;
  const cy = rowOf(cell) + 0.5;
  return from % 2 === to % 2 ? `M ${x1} ${y1} L ${x2} ${y2}` : `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
}

// 盤面の外の管（入口・出口）
function portPath(port: Port): string {
  const [x1, y1] = edgePoint(port.cell, port.side);
  const [x2, y2] = edgePoint(port.cell, port.side, MARGIN * 0.62);
  return `M ${x1} ${y1} L ${x2} ${y2}`;
}

function PipeStroke({ d, flange }: { d: string; flange?: string }) {
  return (
    <>
      <path d={d} fill="none" stroke={COLORS.pipeOuter} strokeWidth={0.46} />
      <path d={d} fill="none" stroke={COLORS.pipeInner} strokeWidth={0.32} />
      <path d={d} fill="none" stroke={COLORS.pipeShine} strokeOpacity={0.45} strokeWidth={0.07} />
      {flange && <path d={flange} fill="none" stroke={COLORS.pipeOuter} strokeWidth={0.1} strokeLinecap="round" />}
    </>
  );
}

function Water({ d, progress = 1 }: { d: string; progress?: number }) {
  // pathLength を 1 にして、満ちた割合だけ線を描く
  const dash = progress < 1 ? { strokeDasharray: `${progress} 1` } : undefined;
  return (
    <>
      <path
        d={d}
        pathLength={1}
        fill="none"
        stroke={COLORS.waterGlow}
        strokeOpacity={0.45}
        strokeWidth={0.3}
        style={dash}
      />
      <path d={d} pathLength={1} fill="none" stroke={COLORS.water} strokeWidth={0.2} style={dash} />
    </>
  );
}

function PipeCell({ pipe, cell }: { pipe: Pipe; cell: number }) {
  const col = colOf(cell);
  const row = rowOf(cell);
  return (
    <g
      // 回すときは、マスの真ん中を軸にして滑らかに回す（transform-box をマスの大きさにするため、透明な四角を入れる）
      className="transition-transform duration-150 ease-out motion-reduce:transition-none"
      style={{
        transform: `rotate(${pipe.turns * 90}deg)`,
        transformBox: "fill-box",
        transformOrigin: "center",
      }}
    >
      <rect x={col} y={row} width={1} height={1} fill="transparent" />
      <PipeStroke d={pipePath(pipe.kind, col, row)} flange={flangePath(pipe.kind, col, row)} />
    </g>
  );
}

export function PipeConnectGame(props: GameProps) {
  const { state, tap, fastForward } = usePipeConnect(props);
  const { board, phase, segments, progress, stage, leak, popups, shake, fast } = state;
  const boardRef = useRef<HTMLDivElement>(null);

  // 漏れたら盤面を揺らす（動きを減らす設定のときは揺らさない）
  useEffect(() => {
    const element = boardRef.current;
    if (!leak || !element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    element.animate(
      [
        { transform: "translate(0, 0)" },
        { transform: "translate(-6px, 2px)" },
        { transform: "translate(5px, -2px)" },
        { transform: "translate(-3px, 1px)" },
        { transform: "translate(0, 0)" },
      ],
      { duration: 360, easing: "ease-out" },
    );
  }, [leak]);

  const lockedCells = new Set(segments.map((segment) => segment.cell));
  const last = segments.at(-1);
  // 水が次に入るマス（そこを先に回しておく）
  const nextCell =
    phase === "ready" || phase === "countdown"
      ? board.inlet.cell
      : phase === "flowing" && last
        ? neighbor(last.cell, last.to)
        : -1;
  const seconds = state.countdown / 1000;
  const countdownWarning = phase === "countdown" && seconds <= COUNTDOWN_WARNING;
  // 漏れて水が飛び散るのを見せてから、結果を重ねる
  const over = phase === "over" && state.wait >= OVER_CARD_DELAY_MS;
  const flowing = phase === "flowing" || phase === "clear" || phase === "over";
  const cellPercent = (cell: number, axis: "x" | "y") =>
    `${(((axis === "x" ? colOf(cell) : rowOf(cell)) + MARGIN + 0.5) / (axis === "x" ? VIEW : VIEW_H)) * 100}%`;

  const status =
    phase === "ready"
      ? "タップで回す"
      : phase === "countdown"
        ? `水まで ${seconds.toFixed(1)} 秒`
        : phase === "flowing"
          ? fast
            ? "早送り中"
            : "水が流れています"
          : phase === "clear"
            ? "クリア！ 次の面へ"
            : "水が漏れた！";

  return (
    // 正方形の盤面と上下の表示が画面の高さに収まるよう、幅を「画面の高さ − ヘッダーなど」までにする
    <div className="mx-auto flex w-full max-w-[min(100%,calc(100dvh-17rem))] min-w-[260px] flex-col gap-2.5 short:max-w-[min(100%,calc(100dvh-13rem))]">
      {/* 面と、水が出るまでの時間・早送り */}
      <div className="flex w-full items-center gap-2 rounded-2xl bg-card px-3 py-2 shadow-sm ring-1 ring-slate-200">
        <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-0.5 text-sm font-extrabold text-primary">
          ステージ {stage}
        </span>
        <span
          className={cn(
            "flex min-w-0 flex-1 items-center gap-1 truncate text-sm font-bold tabular-nums",
            countdownWarning ? "text-rose-600" : phase === "over" ? "text-rose-600" : "text-foreground",
          )}
          aria-live="polite"
        >
          {phase === "countdown" ? (
            <Timer size={15} className="shrink-0" />
          ) : (
            <Droplets size={15} className="shrink-0 text-sky-500" />
          )}
          <span className="truncate">{status}</span>
        </span>
        <button
          type="button"
          onClick={fastForward}
          disabled={(phase !== "countdown" && phase !== "flowing") || fast}
          className="flex shrink-0 items-center gap-1 rounded-full bg-sky-500 px-3 py-1.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-sky-600 disabled:bg-slate-200 disabled:text-slate-400"
        >
          <FastForward size={15} className="fill-current" />
          {/* 幅の狭いスマホでは、状態の文字が切れないようアイコンだけにする */}
          <span className="max-[400px]:sr-only">{phase === "countdown" ? "すぐ流す" : "早送り"}</span>
        </button>
      </div>

      <div
        ref={boardRef}
        // 画面の確認（Playwright）で入口と出口を読み取るための目印（マスの番号:向き）
        data-inlet={`${board.inlet.cell}:${board.inlet.side}`}
        data-outlet={`${board.outlet.cell}:${board.outlet.side}`}
        data-phase={phase}
        className="relative w-full rounded-3xl bg-[radial-gradient(120%_90%_at_50%_0%,#334155_0%,#1e293b_45%,#0f172a_100%)] shadow-[0_10px_30px_-10px_rgba(15,23,42,0.6),inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-slate-900/80 select-none"
      >
        <svg
          viewBox={`${-MARGIN} ${-MARGIN} ${VIEW} ${VIEW_H}`}
          className="block aspect-square w-full"
          strokeLinecap="butt"
          aria-hidden
        >
          {/* マス。水が入ったマスは青く */}
          {board.pipes.map((_, cell) => (
            <rect
              key={`tile-${cell}`}
              x={colOf(cell) + 0.04}
              y={rowOf(cell) + 0.04}
              width={0.92}
              height={0.92}
              rx={0.14}
              fill={
                lockedCells.has(cell)
                  ? "rgba(14,165,233,0.22)"
                  : (rowOf(cell) + colOf(cell)) % 2 === 0
                    ? "rgba(255,255,255,0.06)"
                    : "rgba(0,0,0,0.14)"
              }
            />
          ))}

          {/* 水が次に入るマスを光らせる */}
          {nextCell >= 0 && (
            <rect
              x={colOf(nextCell) + 0.04}
              y={rowOf(nextCell) + 0.04}
              width={0.92}
              height={0.92}
              rx={0.14}
              fill="none"
              stroke={COLORS.waterGlow}
              strokeWidth={0.06}
              className="animate-pulse motion-reduce:animate-none"
            />
          )}

          {/* 入口と出口の管 */}
          <PipeStroke d={portPath(board.inlet)} />
          <PipeStroke d={portPath(board.outlet)} />
          {flowing && <Water d={portPath(board.inlet)} />}
          {phase === "clear" && <Water d={portPath(board.outlet)} />}

          {board.pipes.map((pipe, cell) => (
            <PipeCell key={`pipe-${cell}`} pipe={pipe} cell={cell} />
          ))}

          {/* 水 */}
          {segments.map((segment, i) => (
            <Water
              key={`water-${i}`}
              d={waterPath(segment)}
              progress={i === segments.length - 1 && phase === "flowing" ? progress : 1}
            />
          ))}

          {/* 入口（水のタンク）と出口（旗） */}
          <PortMark port={board.inlet} color={COLORS.inlet} />
          <PortMark port={board.outlet} color={COLORS.outlet} glow={phase === "clear"} />

          {/* 回せなかったマス（水が入った管）を赤く光らせる */}
          {shake && (
            <rect
              key={`locked-${shake.key}`}
              x={colOf(shake.cell) + 0.04}
              y={rowOf(shake.cell) + 0.04}
              width={0.92}
              height={0.92}
              rx={0.14}
              fill={COLORS.leak}
              className="animate-flash motion-reduce:hidden"
              opacity={0}
            />
          )}

          {/* 漏れたところから水があふれる */}
          {leak && <Splash cell={leak.cell} side={leak.side} />}
        </svg>

        {/* 入口と出口の印（アイコンは HTML で重ねる） */}
        <PortIcon port={board.inlet} kind="inlet" />
        <PortIcon port={board.outlet} kind="outlet" />

        {/* マスを押すボタン（見えない） */}
        <div
          className="absolute grid"
          style={{
            left: `${(MARGIN / VIEW) * 100}%`,
            top: `${(MARGIN / VIEW_H) * 100}%`,
            width: `${(COLS / VIEW) * 100}%`,
            height: `${(ROWS / VIEW_H) * 100}%`,
            gridTemplateColumns: `repeat(${COLS}, 1fr)`,
            gridTemplateRows: `repeat(${ROWS}, 1fr)`,
          }}
        >
          {board.pipes.map((pipe, cell) => (
            <button
              key={`button-${cell}`}
              type="button"
              // 画面の確認（Playwright）で盤面を読み取るための目印
              data-cell={cell}
              data-kind={pipe.kind}
              data-turns={pipe.turns % 4}
              aria-label={`${rowOf(cell) + 1}行${colOf(cell) + 1}列の管を回す`}
              onClick={() => tap(cell)}
              className="touch-manipulation rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            />
          ))}
        </div>

        {/* 十字のボーナス・クリアの点 */}
        {popups.map((popup) => (
          <span
            key={popup.id}
            aria-hidden
            className={cn(
              "pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 animate-clear-score font-extrabold whitespace-nowrap text-white",
              popup.big ? "text-2xl" : "text-base",
            )}
            style={{
              left: cellPercent(popup.cell, "x"),
              top: cellPercent(popup.cell, "y"),
              textShadow: `0 0 10px ${popup.big ? COLORS.outlet : COLORS.water}, 0 2px 3px rgba(0,0,0,0.7)`,
            }}
          >
            {popup.text}
          </span>
        ))}

        {over && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center rounded-3xl bg-slate-950/45 p-4 backdrop-blur-[2px]"
          >
            <div className="flex animate-result-pop flex-col items-center gap-1.5 rounded-3xl bg-background px-8 py-5 text-center shadow-2xl ring-1 ring-black/5 motion-reduce:animate-none">
              <span className="text-2xl font-extrabold text-rose-600">水が漏れた！</span>
              <span className="text-sm whitespace-nowrap text-muted-foreground">
                ステージ <span className="font-bold text-foreground">{stage}</span> で終了
              </span>
              <span className="text-xl font-extrabold tabular-nums">{state.score.toLocaleString()} 点</span>
            </div>
          </div>
        )}
      </div>

      <p className="text-center text-sm font-bold text-muted-foreground">
        {phase === "ready"
          ? "管を1つ回すと、水が出るまでの時間が進み始める"
          : `遠回りの長い道ほど高得点 ・ 十字2回で +${CROSS_BONUS}`}
      </p>
    </div>
  );
}

// 入口（水のタンク）・出口（受け口）の丸
function PortMark({ port, color, glow }: { port: Port; color: string; glow?: boolean }) {
  const [x, y] = edgePoint(port.cell, port.side, MARGIN * 0.62);
  return (
    <circle
      cx={x}
      cy={y}
      r={0.26}
      fill={color}
      stroke="white"
      strokeWidth={0.05}
      className={glow ? "animate-pulse motion-reduce:animate-none" : undefined}
    />
  );
}

function PortIcon({ port, kind }: { port: Port; kind: "inlet" | "outlet" }) {
  const [x, y] = edgePoint(port.cell, port.side, MARGIN * 0.62);
  const Icon = kind === "inlet" ? Droplets : Flag;
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center text-white"
      style={{ left: `${((x + MARGIN) / VIEW) * 100}%`, top: `${((y + MARGIN) / VIEW_H) * 100}%` }}
    >
      <Icon className="size-3 sm:size-3.5" strokeWidth={2.5} />
    </span>
  );
}

// 漏れたところ（マスの辺）から水が飛び散る（止まるまで、くり返し噴き出す）
function Splash({ cell, side }: { cell: number; side: Dir }) {
  const [x, y] = edgePoint(cell, side);
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r={0.3}
        fill="none"
        stroke={COLORS.leak}
        strokeWidth={0.06}
        className="animate-dot-burst motion-reduce:hidden"
        style={{ "--burst": 2.6, transformBox: "fill-box", transformOrigin: "center" } as CSSProperties}
      />
      {Array.from({ length: 10 }, (_, i) => {
        const angle = (i / 10) * Math.PI * 2;
        const distance = 0.55 + (i % 3) * 0.2;
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={0.08 + (i % 2) * 0.04}
            fill={i % 4 === 0 ? COLORS.waterGlow : COLORS.water}
            className="animate-pipe-splash motion-reduce:hidden"
            style={
              {
                // SVG の中では px が盤面の座標（1 = 1マス）になる
                "--sx": `${Math.cos(angle) * distance}px`,
                "--sy": `${Math.sin(angle) * distance}px`,
                transformBox: "fill-box",
                transformOrigin: "center",
                animationDelay: `${(i % 4) * 90}ms`,
              } as CSSProperties
            }
          />
        );
      })}
    </g>
  );
}
