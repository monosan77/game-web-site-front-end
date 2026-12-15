"use client";

import { useEffect, useRef, type CSSProperties, type PointerEvent } from "react";
import { Droplet, Heart, Leaf, Moon, Star, Timer, Zap, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import {
  COLS,
  COMBO_CHEERS,
  DROP_COLORS,
  MAX_COMBO_BONUS,
  MOVE_LIMIT,
  MOVE_WARNING,
  ROWS,
  SHAPES,
  TIME_LIMIT,
  TIME_WARNING,
  TIER_COLORS,
} from "@/app/play/[slug]/_games/dropCombo/constants";
import { comboMultiplier, comboTier, groupPoints } from "@/app/play/[slug]/_games/dropCombo/logic";
import { useDropCombo } from "@/app/play/[slug]/_games/dropCombo/useDropCombo";

// 色ごとの印（色の見分けが苦手な人も区別できるように）
const MARKS: LucideIcon[] = [Heart, Star, Leaf, Droplet, Moon];

// マスの位置（盤面に対する割合）
const cellStyle = (cell: number): CSSProperties => ({
  left: `${((cell % COLS) / COLS) * 100}%`,
  top: `${(Math.floor(cell / COLS) / ROWS) * 100}%`,
  width: `${100 / COLS}%`,
  height: `${100 / ROWS}%`,
});

// ドロップの見た目。左上に光を入れて、ぷっくりした玉に見せる
const dropBackground = (color: string) =>
  `radial-gradient(circle at 34% 28%, rgba(255,255,255,0.7) 0%, rgba(255,255,255,0.15) 32%, transparent 52%), radial-gradient(circle at 50% 120%, rgba(0,0,0,0.3), transparent 60%), ${color}`;

function DropBody({ color, className, style }: { color: number; className?: string; style?: CSSProperties }) {
  const Mark = MARKS[color];
  return (
    <div
      className={cn("flex items-center justify-center rounded-full", className)}
      style={{
        background: dropBackground(DROP_COLORS[color]),
        boxShadow: "0 3px 5px rgba(0,0,0,0.45), inset 0 -3px 0 rgba(0,0,0,0.18)",
        ...style,
      }}
    >
      <Mark className="size-[42%] fill-white/35 text-white/85" strokeWidth={2.5} aria-hidden />
    </div>
  );
}

// 消えたドロップから飛び散る粒。コンボの段階が上がるほど数が増え、遠くまで飛ぶ
function Sparks({ cell, color, tier }: { cell: number; color: number; tier: number }) {
  const count = 4 + tier * 2;
  // マスごとに向きをずらして、同じ形に見えないようにする
  const offset = (cell * 47) % 360;
  return Array.from({ length: count }, (_, i) => {
    const angle = ((offset + (i * 360) / count) * Math.PI) / 180;
    // 粒の大きさに対する割合。1つおきに近くに落とす
    const distance = (360 + tier * 110) * (i % 2 === 0 ? 1 : 0.65);
    const white = tier >= 2 && i % 3 === 0;
    return (
      <span
        key={i}
        aria-hidden
        className="absolute inset-0 m-auto animate-drop-spark rounded-full motion-reduce:hidden"
        style={
          {
            // 段階が上がるほど粒も大きくする
            width: `${16 + tier * 3}%`,
            height: `${16 + tier * 3}%`,
            "--sx": `${Math.cos(angle) * distance}%`,
            "--sy": `${Math.sin(angle) * distance}%`,
            background: white ? "#fff" : DROP_COLORS[color],
            boxShadow: `0 0 6px ${white ? "#fff" : DROP_COLORS[color]}`,
          } as CSSProperties
        }
      />
    );
  });
}

export function DropComboGame(props: GameProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const boardElRef = useRef<HTMLDivElement>(null);
  const {
    board,
    phase,
    held,
    moved,
    timeLeft,
    moveLeft,
    score,
    cleared,
    maxCombo,
    bonus,
    clearing,
    combo,
    popups,
    result,
    fallKey,
    grab,
    drag,
    release,
  } = useDropCombo(props);

  // 指の位置を、盤面に対する割合（0〜1）にする
  const position = (event: PointerEvent<HTMLElement>) => {
    const rect = gridRef.current!.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height };
  };
  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    const { x, y } = position(event);
    if (x < 0 || y < 0 || x >= 1 || y >= 1) return;
    if (grab(x, y)) event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const { x, y } = position(event);
    drag(x, y);
  };

  const seconds = timeLeft / 1000;
  const timeWarning = phase !== "ready" && phase !== "over" && seconds <= TIME_WARNING;
  const moveSeconds = moveLeft / 1000;
  const moveWarning = moved && moveSeconds <= MOVE_WARNING;
  const clearingCombo = new Map(clearing.map(({ cell, combo }) => [cell, combo]));
  const over = phase === "over";
  // いまのコンボの段階。盤面のまわりの光と、下のコンボ数の文字に使う
  const tier = phase === "resolving" ? comboTier(combo) : 0;
  const lastPopup = popups.at(-1);

  // コンボが増えてきたら、かたまりが消えるたびに盤面を揺らす（動きを減らす設定のときは揺らさない）
  useEffect(() => {
    const level = comboTier(combo);
    const element = boardElRef.current;
    if (level < 2 || !element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const power = (level - 1) * 2.5;
    element.animate(
      [
        { transform: "translate(0, 0)" },
        { transform: `translate(${-power}px, ${power * 0.6}px)` },
        { transform: `translate(${power}px, ${-power * 0.4}px)` },
        { transform: `translate(${-power * 0.5}px, ${-power * 0.3}px)` },
        { transform: "translate(0, 0)" },
      ],
      { duration: 240, easing: "ease-out" },
    );
  }, [combo]);

  return (
    // 正方形の盤面と上下の表示が画面の高さに収まるよう、幅を「画面の高さ − ヘッダーなど」までにする
    <div className="mx-auto flex w-full max-w-[min(100%,calc(100dvh-17rem))] min-w-[260px] flex-col gap-2.5 short:max-w-[min(100%,calc(100dvh-13rem))]">
      {/* 残り時間と、いちばん多かったコンボ */}
      <div className="flex w-full items-center gap-3 rounded-2xl bg-card px-3 py-2 shadow-sm ring-1 ring-slate-200">
        <span
          className={cn(
            "flex w-[6.5rem] shrink-0 items-center gap-1.5 text-sm font-bold whitespace-nowrap tabular-nums",
            timeWarning ? "text-rose-600" : "text-foreground",
          )}
        >
          <Timer size={16} />
          <span className={cn("text-lg leading-none font-extrabold", timeWarning ? "text-rose-600" : "text-primary")}>
            {seconds.toFixed(1)}
          </span>
          秒
        </span>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 shadow-inner">
          <div
            className={cn(
              "h-full rounded-full bg-gradient-to-r transition-[width] duration-100 ease-linear",
              timeWarning ? "from-rose-400 to-rose-600" : "from-sky-400 to-primary",
            )}
            style={{ width: `${(seconds / TIME_LIMIT) * 100}%` }}
          />
        </div>
        <span className="flex shrink-0 items-center gap-1 text-sm whitespace-nowrap text-muted-foreground">
          <Zap size={14} className="fill-amber-400 text-amber-500" />
          最大 <span className="font-bold text-foreground tabular-nums">{maxCombo}</span> コンボ
        </span>
      </div>

      <div
        ref={boardElRef}
        role="application"
        aria-label={`ドロップコンボの盤面（残り ${Math.ceil(seconds)} 秒）`}
        className={cn(
          "relative w-full touch-none rounded-3xl bg-[radial-gradient(120%_90%_at_50%_0%,#334155_0%,#1e293b_45%,#0f172a_100%)] p-2.5 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.6),inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-slate-900/80 transition-shadow duration-200 select-none [-webkit-touch-callout:none]",
          phase === "holding" && moved && (moveWarning ? "ring-4 ring-rose-500/80" : "ring-2 ring-sky-400/60"),
        )}
        // コンボが増えるほど、盤面のまわりを強く光らせる
        style={
          tier > 0
            ? {
                boxShadow: `0 0 ${10 + tier * 8}px ${tier * 2}px ${TIER_COLORS[tier]}99, 0 10px 30px -10px rgba(15,23,42,0.6)`,
              }
            : undefined
        }
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={release}
        onPointerCancel={release}
      >
        {/* 上から落ちてくるドロップが盤面の外に見えないよう上だけ切る（光や文字は左右・下にはみ出してよい） */}
        <div ref={gridRef} className="relative isolate aspect-square w-full [clip-path:inset(-3%_-12%_-12%_-12%)]">
          {/* マスの市松模様 */}
          {board.map((_, cell) => (
            <div
              key={`tile-${cell}`}
              aria-hidden
              className={cn(
                "pointer-events-none absolute rounded-md",
                (Math.floor(cell / COLS) + (cell % COLS)) % 2 === 0 ? "bg-white/[0.04]" : "bg-black/10",
              )}
              style={cellStyle(cell)}
            />
          ))}

          {/* かたまりが消えるたびに、そのまわりから盤面がその色で光る */}
          {lastPopup && phase === "resolving" && (
            <div
              key={`glow-${lastPopup.id}`}
              aria-hidden
              className="pointer-events-none absolute -inset-[3%] animate-drop-glow rounded-2xl motion-reduce:hidden"
              style={
                {
                  "--glow": 0.25 + comboTier(lastPopup.combo) * 0.12,
                  background: `radial-gradient(circle at ${lastPopup.x * 100}% ${lastPopup.y * 100}%, ${DROP_COLORS[lastPopup.group.color]} 0%, transparent ${45 + comboTier(lastPopup.combo) * 12}%)`,
                } as CSSProperties
              }
            />
          )}

          {board.map((drop, cell) => {
            const isHeld = held?.cell === cell;
            const vanishCombo = clearingCombo.get(cell);
            const vanishing = vanishCombo !== undefined;
            const vanishTier = vanishing ? comboTier(vanishCombo) : 0;
            return (
              <div
                // 落ちてきたドロップは、落ちるたびに作り直して落ちる演出をやり直す。入れ替わったドロップは位置の変化で滑らせる
                key={drop.fall > 0 ? `${drop.id}-${fallKey}` : drop.id}
                // 画面の確認（Playwright）で盤面を読み取るための目印
                data-cell={cell}
                data-color={drop.color}
                className={cn(
                  "pointer-events-none absolute flex items-center justify-center transition-[left,top] duration-75 ease-out motion-reduce:transition-none",
                  drop.fall > 0 && "animate-gem-drop motion-reduce:animate-none",
                )}
                style={{ ...cellStyle(cell), "--drop": drop.fall } as CSSProperties}
              >
                <DropBody
                  color={drop.color}
                  className={cn(
                    "size-[84%] transition-[opacity,transform] duration-150",
                    isHeld && "opacity-30",
                    vanishing && "animate-gem-clear motion-reduce:animate-none",
                  )}
                />
                {vanishing && (
                  <>
                    <div
                      aria-hidden
                      className="absolute size-[84%] animate-dot-burst rounded-full motion-reduce:hidden"
                      style={
                        {
                          "--burst": 1.9 + vanishTier * 0.35,
                          border: `${3 + vanishTier}px solid ${DROP_COLORS[drop.color]}`,
                          boxShadow: `0 0 ${12 + vanishTier * 6}px ${DROP_COLORS[drop.color]}`,
                        } as CSSProperties
                      }
                    />
                    <Sparks cell={cell} color={drop.color} tier={vanishTier} />
                  </>
                )}
              </div>
            );
          })}

          {/* つかんでいるドロップは指についてくる。まわりの輪で操作の残り時間を見せる */}
          {held && (
            <div
              aria-hidden
              className="pointer-events-none absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
              style={{
                left: `${held.x * 100}%`,
                top: `${held.y * 100}%`,
                width: `${100 / COLS}%`,
                height: `${100 / ROWS}%`,
              }}
            >
              {moved && (
                <div
                  className="absolute -inset-[12%] rounded-full"
                  style={{
                    background: `conic-gradient(${moveWarning ? "#f43f5e" : "#38bdf8"} ${(moveLeft / (MOVE_LIMIT * 1000)) * 360}deg, rgba(255,255,255,0.15) 0deg)`,
                    mask: "radial-gradient(circle, transparent 60%, black 61%)",
                    WebkitMask: "radial-gradient(circle, transparent 60%, black 61%)",
                  }}
                />
              )}
              <DropBody
                color={board[held.cell].color}
                className="size-[96%]"
                style={{
                  boxShadow: `0 0 0 2px rgba(255,255,255,0.9), 0 0 16px 4px ${DROP_COLORS[board[held.cell].color]}, 0 8px 14px rgba(0,0,0,0.5)`,
                }}
              />
            </div>
          )}

          {/* 消えたかたまりの形と点 */}
          {popups.map((popup) => {
            const shape = popup.group.shape;
            const special = shape !== null && shape !== "four";
            const big = comboTier(popup.combo) >= 2;
            return (
              <span
                key={popup.id}
                aria-hidden
                className={cn(
                  "pointer-events-none absolute z-30 flex -translate-x-1/2 -translate-y-1/2 animate-clear-score flex-col items-center leading-tight font-extrabold whitespace-nowrap text-white",
                  special ? (big ? "text-2xl" : "text-xl") : big ? "text-lg" : "text-base",
                )}
                style={{
                  left: `${popup.x * 100}%`,
                  top: `${popup.y * 100}%`,
                  textShadow: `0 0 10px ${DROP_COLORS[popup.group.color]}, 0 2px 3px rgba(0,0,0,0.7)`,
                }}
              >
                {special && <span>{SHAPES[shape].label}！</span>}
                <span className={special ? "text-sm" : undefined}>+{groupPoints(popup.group)}</span>
              </span>
            );
          })}

          {/* 1回の操作の点 */}
          {result &&
            phase !== "resolving" &&
            (() => {
              const resultTier = comboTier(result.combo);
              return (
                <div
                  key={`result-${result.key}`}
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 top-[38%] z-30 flex animate-clear-score flex-col items-center font-extrabold text-white"
                  style={{ textShadow: "0 0 12px rgba(56,189,248,0.9), 0 2px 4px rgba(0,0,0,0.7)" }}
                >
                  <span className="text-3xl tabular-nums">+{result.points.toLocaleString()}</span>
                  {result.combo > 1 && (
                    <span className="text-sm">
                      {result.combo} コンボ ×{comboMultiplier(result.combo)}
                    </span>
                  )}
                  {COMBO_CHEERS[resultTier] && (
                    <span
                      className="mt-0.5 text-3xl"
                      // ドロップの上でも読めるよう、白い文字を段階の色で光らせる
                      style={{
                        textShadow: `0 0 4px ${TIER_COLORS[resultTier]}, 0 0 12px ${TIER_COLORS[resultTier]}, 0 0 22px ${TIER_COLORS[resultTier]}, 0 2px 4px rgba(0,0,0,0.8)`,
                      }}
                    >
                      {COMBO_CHEERS[resultTier]}
                    </span>
                  )}
                </div>
              );
            })()}
        </div>

        {over && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center rounded-3xl bg-slate-950/45 p-4 backdrop-blur-[2px]"
          >
            <div className="flex animate-result-pop flex-col items-center gap-1.5 rounded-3xl bg-background px-8 py-5 text-center shadow-2xl ring-1 ring-black/5 motion-reduce:animate-none">
              <span className="text-2xl font-extrabold text-primary">タイムアップ</span>
              <span className="text-sm text-muted-foreground">
                消した <span className="font-bold text-foreground">{cleared}</span> 個
              </span>
              {/* 最大コンボのボーナスの内訳 */}
              <span className="flex items-center gap-1 text-sm font-bold text-amber-600 tabular-nums">
                <Zap size={14} className="fill-amber-400 text-amber-500" />
                最大 {maxCombo} コンボ ボーナス +{bonus.toLocaleString()}
              </span>
              <span className="text-xl font-extrabold tabular-nums">{score.toLocaleString()} 点</span>
            </div>
          </div>
        )}
      </div>

      {/* いまの状態の案内 */}
      {/* コンボ数の文字が大きくなっても下がずれないよう、高さは決めておく */}
      <div className="flex h-8 items-center justify-center" aria-live="polite">
        {!over && (
          <p
            className={cn(
              "flex items-center gap-2 rounded-full px-3.5 py-1 text-sm font-bold tabular-nums",
              phase === "holding" && moved
                ? cn("bg-card shadow-sm ring-1 ring-slate-200", moveWarning ? "text-rose-600" : "text-foreground")
                : "text-muted-foreground",
            )}
          >
            {phase === "ready"
              ? "ドロップをつかんで動かし、同じ色を3つ以上並べよう"
              : phase === "holding"
                ? moved
                  ? `操作 のこり ${moveSeconds.toFixed(1)} 秒`
                  : `動かすと ${MOVE_LIMIT} 秒の操作が始まる`
                : phase === "resolving"
                  ? combo > 0 && (
                      <span
                        key={combo}
                        className={cn(
                          "flex items-baseline gap-1 text-foreground motion-reduce:animate-none",
                          tier >= 2 ? "animate-combo-callout" : "animate-result-pop",
                        )}
                      >
                        <Zap size={14 + tier * 2} className="fill-amber-400 text-amber-500" />
                        <span
                          className={cn(
                            "leading-none font-extrabold",
                            ["text-xl", "text-2xl", "text-2xl", "text-3xl", "text-3xl"][tier],
                          )}
                          style={{
                            color: TIER_COLORS[tier],
                            textShadow: tier >= 2 ? `0 0 10px ${TIER_COLORS[tier]}88` : undefined,
                          }}
                        >
                          {combo}
                        </span>
                        コンボ
                      </span>
                    )
                  : `最大コンボ × ${MAX_COMBO_BONUS} 点が、最後にボーナスで入る`}
          </p>
        )}
      </div>
    </div>
  );
}
