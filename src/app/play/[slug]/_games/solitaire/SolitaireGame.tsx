"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Flag, RotateCcw, Timer, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { PlayingCard } from "@/app/play/[slug]/_games/PlayingCard";
import { type Card, SUITS, SUIT_SYMBOLS, cardName, isRedSuit } from "@/app/play/[slug]/_games/playingCards";
import { useDragDrop, type DragPoint } from "@/app/play/[slug]/_games/useDragDrop";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  BOARD_ASPECT,
  CONFETTI_COUNT,
  GIVE_UP_CONFIRM_MS,
  MOVE_ANIMATION_MS,
  TAP_TOLERANCE_PX,
  WARNING_SECONDS,
} from "@/app/play/[slug]/_games/solitaire/constants";
import { COLUMNS, type Source, movingCards, timeBonus } from "@/app/play/[slug]/_games/solitaire/logic";
import {
  FOUNDATION_SLOT,
  STOCK_SLOT,
  WASTE_SLOT,
  computeLayout,
  dropTarget,
  placeCards,
  slotX,
  type Layout,
} from "@/app/play/[slug]/_games/solitaire/layout";
import { playMiss } from "@/app/play/[slug]/_games/solitaire/sounds";
import { hasUsefulMove } from "@/app/play/[slug]/_games/solitaire/solver";
import { useSolitaire } from "@/app/play/[slug]/_games/solitaire/useSolitaire";

// 重なりの順番: 直前に動いたカードと、運んでいるカードを上に出す
const Z_MOVED = 500;
const Z_DRAGGING = 1000;
// 山札のボタン（山札のカードより上）
const Z_STOCK_BUTTON = 100;

function formatTime(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// 紙吹雪の色（盤面の緑の上で目立つ色）
const CONFETTI_COLORS = ["#facc15", "#f43f5e", "#38bdf8", "#a3e635", "#fb923c", "#ffffff"];
// 組札のカードが跳ねるときの、マークごとのずれ（ms）
const BOUNCE_STAGGER_MS = 110;

// クリアしたときの紙吹雪。出たときに1回だけ位置と動きを決める
function Confetti() {
  const [pieces] = useState(() =>
    Array.from({ length: CONFETTI_COUNT }, (_, i) => ({
      left: 15 + Math.random() * 70,
      size: 6 + Math.random() * 5,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      delay: Math.random() * 250,
      dx: (Math.random() - 0.5) * 260,
      up: -(60 + Math.random() * 140),
      dy: 220 + Math.random() * 280,
      rot: (Math.random() - 0.5) * 1080,
    })),
  );
  return (
    <div className="pointer-events-none absolute inset-0 z-[1900] motion-reduce:hidden">
      {pieces.map((piece, i) => (
        <span
          key={i}
          className="absolute top-[35%] animate-confetti rounded-[2px]"
          style={
            {
              left: `${piece.left}%`,
              width: piece.size,
              height: piece.size * 0.6,
              background: piece.color,
              animationDelay: `${piece.delay}ms`,
              "--dx": `${piece.dx}px`,
              "--up": `${piece.up}px`,
              "--dy": `${piece.dy}px`,
              "--rot": `${piece.rot}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

function Slot({ layout, slot, y, children }: { layout: Layout; slot: number; y: number; children?: ReactNode }) {
  return (
    <div
      className="absolute flex items-center justify-center rounded-[10%] border-2 border-white/25 bg-black/10"
      style={{ left: slotX(layout, slot), top: y, width: layout.cardW, height: layout.cardH }}
    >
      {children}
    </div>
  );
}

export function SolitaireGame(props: GameProps) {
  const boardRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const {
    stage,
    board,
    phase,
    overReason,
    moved,
    canUndo,
    remainingMs,
    timeLimitMs,
    clearResult,
    move,
    tap,
    drawCard,
    undo,
    giveUp,
  } = useSolitaire(props);
  // 「終了」を1回押して、もう一度押すのを待っている
  const [confirmGiveUp, setConfirmGiveUp] = useState(false);
  // 運び始めた位置（画面の座標）
  const [dragStart, setDragStart] = useState<DragPoint | null>(null);
  const dragStartRef = useRef<DragPoint | null>(null);

  useEffect(() => {
    const element = boardRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!confirmGiveUp) return;
    const timer = window.setTimeout(() => setConfirmGiveUp(false), GIVE_UP_CONFIRM_MS);
    return () => window.clearTimeout(timer);
  }, [confirmGiveUp]);

  const playable = (phase === "ready" || phase === "playing") && !props.paused;
  const layout = width > 0 ? computeLayout(width) : null;
  const placements = layout ? placeCards(board, layout) : null;
  const stuck = useMemo(() => phase === "playing" && !hasUsefulMove(board), [board, phase]);

  function finishDrag() {
    dragStartRef.current = null;
    setDragStart(null);
  }

  const { drag, dragHandlers } = useDragDrop<Source>({
    disabled: !playable,
    onStart: () => primeAudio(),
    onMove: (_, point) => {
      if (dragStartRef.current === null) {
        dragStartRef.current = point;
        setDragStart(point);
      }
    },
    onDrop: (source, point) => {
      // スマホでは指を離したときでないと音を鳴らせるようにならない
      primeAudio();
      const start = dragStartRef.current;
      finishDrag();
      if (!start || !layout || !placements) return;
      const dx = point.x - start.x;
      const dy = point.y - start.y;
      if (Math.hypot(dx, dy) < TAP_TOLERANCE_PX) {
        tap(source);
        return;
      }
      const first = movingCards(board, source)[0];
      const from = first !== undefined ? placements.get(first) : undefined;
      if (!from) return;
      const target = dropTarget(layout, from.x + layout.cardW / 2 + dx, from.y + layout.cardH / 2 + dy);
      if (!target || !move(source, target)) {
        playMiss();
      }
    },
    onCancel: finishDrag,
  });

  const dragging = new Set<Card>(drag ? movingCards(board, drag.item) : []);
  const movedSet = new Set(moved);
  const offset = drag && dragStart ? { x: drag.point.x - dragStart.x, y: drag.point.y - dragStart.y } : null;

  const seconds = Math.ceil(remainingMs / 1000);
  const ratio = remainingMs / timeLimitMs;
  const warning = seconds <= WARNING_SECONDS;
  const over = phase === "over";
  const cleared = phase === "cleared";
  const stockEmpty = board.stock.length === 0;

  return (
    // PC: 盤面は縦長なので、全体が画面の高さに収まるよう、幅を「(画面の高さ − ヘッダー・スコア・操作説明など) ÷ 縦横比」までにする。
    // スマホ（指で操作する・幅 640px 未満）: 高さで幅を絞るとカードが小さくなって操作しづらいので、画面の幅いっぱいに使う（下の説明文はスクロールで見る）。
    // タブレットは幅いっぱいにすると縦に長くなりすぎるので、PC と同じく高さで絞る
    <div
      className="mx-auto flex w-full max-w-(--board-max-width) flex-col gap-2 pointer-coarse:max-sm:max-w-none"
      style={{ "--board-max-width": `max(300px, calc((100dvh - 21rem) / ${BOARD_ASPECT}))` } as CSSProperties}
    >
      <div className="flex w-full items-center justify-between gap-2 text-sm font-bold tabular-nums">
        <div className="flex items-center gap-3">
          <span className="text-primary">第 {stage} 配り</span>
          <span
            className={cn("flex items-center gap-1", warning ? "text-rose-600" : "text-foreground")}
            aria-label="残り時間"
          >
            <Timer size={15} />
            {formatTime(remainingMs)}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="sm" onClick={undo} disabled={!canUndo || !playable}>
            <Undo2 />
            戻す
          </Button>
          <Button
            variant={confirmGiveUp ? "destructive" : "ghost"}
            size="sm"
            disabled={!playable}
            onClick={() => {
              if (confirmGiveUp) {
                setConfirmGiveUp(false);
                giveUp();
              } else {
                setConfirmGiveUp(true);
              }
            }}
          >
            <Flag />
            {confirmGiveUp ? "もう一度押すと終了" : "終了"}
          </Button>
        </div>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-100 ease-linear",
            warning ? "bg-rose-500" : ratio < 0.3 ? "bg-amber-400" : "bg-primary",
          )}
          style={{ width: `${Math.max(0, ratio) * 100}%` }}
        />
      </div>

      {/* isolate: カードの z-index（最大 1000 以上）を盤面の中だけで効かせる。ないとリザルトのダイアログより前に出る */}
      <div
        ref={boardRef}
        role="application"
        aria-label={`ソリティアの盤面（第 ${stage} 配り、組札 ${board.foundations.reduce((a, b) => a + b, 0)} / 52 枚）`}
        className={cn(
          // 緑のフェルトの台（中央を明るく、ふちを暗く）
          "relative isolate w-full touch-none overflow-hidden rounded-2xl bg-[radial-gradient(ellipse_at_50%_35%,#16a34a_0%,#15803d_45%,#14532d_100%)] shadow-[inset_0_0_24px_rgba(0,0,0,0.35)] select-none [-webkit-touch-callout:none]",
          over && "pointer-events-none animate-shake motion-reduce:animate-none",
        )}
        style={{ aspectRatio: `1 / ${BOARD_ASPECT}` }}
      >
        {layout && placements && (
          <>
            {/* 置き場所の枠 */}
            <Slot layout={layout} slot={STOCK_SLOT} y={layout.pad}>
              {stockEmpty && board.waste.length > 0 && (
                <RotateCcw className="text-white/60" size={layout.cardW * 0.45} />
              )}
            </Slot>
            <Slot layout={layout} slot={WASTE_SLOT} y={layout.pad} />
            {SUITS.map((suit, i) => (
              <Slot key={suit} layout={layout} slot={FOUNDATION_SLOT + i} y={layout.pad}>
                <span
                  className={cn("leading-none opacity-40", isRedSuit(i) ? "text-rose-200" : "text-white")}
                  style={{ fontSize: layout.cardW * 0.55 }}
                >
                  {SUIT_SYMBOLS[suit]}
                </span>
              </Slot>
            ))}
            {Array.from({ length: COLUMNS }, (_, col) => (
              <Slot key={col} layout={layout} slot={col} y={layout.tableauY} />
            ))}

            {/* カード。並び順を変えずに位置だけ動かすので、動くアニメーションが途切れない */}
            {Array.from(placements.entries())
              .sort(([a], [b]) => a - b)
              .map(([card, place]) => {
                const isDragging = dragging.has(card);
                const x = place.x + (isDragging && offset ? offset.x : 0);
                const y = place.y + (isDragging && offset ? offset.y : 0);
                const z = place.z + (isDragging ? Z_DRAGGING : movedSet.has(card) ? Z_MOVED : 0);
                // クリアしたら、組札の一番上のカードを跳ねさせる
                const bounce = cleared && place.source?.kind === "foundation" ? place.source.suit : null;
                const style: CSSProperties = {
                  width: layout.cardW,
                  height: layout.cardH,
                  transform: `translate(${x}px, ${y}px)`,
                  zIndex: z,
                  transitionDuration: isDragging ? "0ms" : `${MOVE_ANIMATION_MS}ms`,
                };
                return (
                  <div
                    key={card}
                    aria-label={place.faceUp ? cardName(card) : "裏向きのカード"}
                    className={cn(
                      "absolute top-0 left-0 transition-transform ease-out motion-reduce:transition-none",
                      place.source && playable && "cursor-grab active:cursor-grabbing",
                      isDragging && "drop-shadow-lg",
                    )}
                    style={style}
                    {...(place.source ? dragHandlers(place.source) : {})}
                  >
                    <div
                      className={cn("size-full", bounce !== null && "animate-card-bounce motion-reduce:animate-none")}
                      style={bounce !== null ? { animationDelay: `${bounce * BOUNCE_STAGGER_MS}ms` } : undefined}
                    >
                      <PlayingCard
                        key={place.faceUp ? "up" : "down"}
                        card={card}
                        faceUp={place.faceUp}
                        className={place.faceUp ? "animate-card-flip motion-reduce:animate-none" : undefined}
                      />
                    </div>
                  </div>
                );
              })}

            {/* 山札をめくるボタン（山札のカードの上に重ねる） */}
            <button
              type="button"
              aria-label={stockEmpty ? "めくった札を山札に戻す" : `山札をめくる（残り ${board.stock.length} 枚）`}
              disabled={!playable || (stockEmpty && board.waste.length === 0)}
              onClick={drawCard}
              className="absolute rounded-[10%] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 enabled:cursor-pointer"
              style={{
                left: slotX(layout, STOCK_SLOT),
                top: layout.pad,
                width: layout.cardW,
                height: layout.cardH,
                zIndex: Z_STOCK_BUTTON,
              }}
            />
          </>
        )}

        {/* 配りの始まりの演出。表示して消える */}
        {stage > 1 && (
          <div
            key={stage}
            aria-live="polite"
            className="pointer-events-none absolute inset-0 z-[2000] flex animate-stage-banner items-center justify-center motion-reduce:hidden"
          >
            <span className="text-4xl font-extrabold text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)]">
              第 {stage} 配り
            </span>
          </div>
        )}

        {clearResult && <Confetti />}
        {clearResult && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute inset-0 z-[2000] flex items-center justify-center"
          >
            <div className="flex animate-result-pop flex-col items-center gap-1 rounded-2xl bg-foreground/80 px-6 py-4 text-background shadow-lg motion-reduce:animate-none">
              <span className="text-2xl font-extrabold tracking-widest">CLEAR!</span>
              <span className="text-sm font-bold tabular-nums">クリア +{clearResult.clear}</span>
              <span className="text-sm font-bold tabular-nums">タイムボーナス +{clearResult.time}</span>
            </div>
          </div>
        )}

        {over && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute inset-0 z-[2000] flex items-center justify-center"
          >
            <span className="rounded-2xl bg-rose-600/90 px-6 py-3 text-2xl font-extrabold tracking-widest text-white shadow-lg">
              {overReason === "time" ? "TIME UP" : "おしまい"}
            </span>
          </div>
        )}

        {phase === "ready" && !props.paused && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 z-[2000] flex justify-center">
            <p className="rounded-full bg-foreground/75 px-4 py-2 text-sm font-bold text-background shadow-lg">
              カードを動かすか、山札をめくるとスタート
            </p>
          </div>
        )}

        {stuck && !props.paused && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 z-[2000] flex justify-center px-3">
            <p className="rounded-2xl bg-foreground/80 px-4 py-2 text-center text-sm font-bold text-background shadow-lg">
              動かせるカードが見つかりません
              <br />
              「戻す」でやり直すか、「終了」で終わりにできます
            </p>
          </div>
        )}
      </div>

      <p className="text-center text-xs font-bold text-muted-foreground tabular-nums">
        組札 {board.foundations.reduce((a, b) => a + b, 0)} / 52 枚 ・ 今クリアすると タイムボーナス{" "}
        <span className="text-primary">+{timeBonus(remainingMs)}</span>
      </p>
    </div>
  );
}
