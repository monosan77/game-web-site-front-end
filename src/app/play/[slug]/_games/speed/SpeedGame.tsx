"use client";

import {
  Bird,
  Cat,
  Dog,
  Hand,
  Heart,
  Panda,
  Play,
  Rabbit,
  Rat,
  Snail,
  Squirrel,
  Trophy,
  Turtle,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { PlayingCard } from "@/app/play/[slug]/_games/PlayingCard";
import { type Card, cardName } from "@/app/play/[slug]/_games/playingCards";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { HAND_SIZE, LIVES, RIVALS, type RivalKey } from "@/app/play/[slug]/_games/speed/constants";
import { remaining, topOf, type Table } from "@/app/play/[slug]/_games/speed/logic";
import { useSpeed } from "@/app/play/[slug]/_games/speed/useSpeed";

const RIVAL_ICONS: Record<RivalKey, LucideIcon> = {
  snail: Snail,
  turtle: Turtle,
  panda: Panda,
  rat: Rat,
  dog: Dog,
  cat: Cat,
  squirrel: Squirrel,
  rabbit: Rabbit,
  bird: Bird,
  zap: Zap,
};

// 札の位置と幅（盤の幅を 100 とした値）。札の高さは幅の 1.4 倍
type Spot = { x: number; y: number; w: number };
const BOARD_HEIGHT = 98;
const PLAYER_SPOT = (slot: number): Spot => ({ x: 3 + slot * 20, y: 68, w: 19 });
const PLAYER_STOCK: Spot = { x: 84.5, y: 71, w: 13 };
const RIVAL_SPOT = (slot: number): Spot => ({ x: 23 + slot * 15.5, y: 3, w: 14 });
const RIVAL_STOCK: Spot = { x: 5, y: 3, w: 13 };
const PILE_SPOT = (pile: number): Spot => ({ x: pile === 0 ? 27 : 53, y: 31.5, w: 20 });

type Placed = { card: Card; spot: Spot; faceUp: boolean; z: number; tilt: number };

// 札ごとに決まった、台札の上での少しの傾き（手で置いたように見せる）
const tiltOf = (card: Card) => ((card * 37) % 11) - 5;

function placeCards({ player, rival, piles }: Table): Placed[] {
  const placed: Placed[] = [];
  const stock = (cards: Card[], spot: Spot) =>
    cards.forEach((card, i) => placed.push({ card, spot, faceUp: false, z: i, tilt: 0 }));
  const hand = (cards: (Card | null)[], spotOf: (slot: number) => Spot) =>
    cards.forEach((card, slot) => {
      if (card !== null) placed.push({ card, spot: spotOf(slot), faceUp: true, z: 30, tilt: 0 });
    });
  stock(rival.stock, RIVAL_STOCK);
  stock(player.stock, PLAYER_STOCK);
  hand(rival.hand, RIVAL_SPOT);
  hand(player.hand, PLAYER_SPOT);
  piles.forEach((pile, p) =>
    // 上の3枚だけ描く（それより下は見えない）
    pile.slice(-3).forEach((card, i) =>
      placed.push({
        card,
        spot: PILE_SPOT(p),
        faceUp: true,
        z: 40 + Math.max(0, pile.length - 3) + i,
        tilt: tiltOf(card),
      }),
    ),
  );
  // 番号順に並べて、要素の並びを変えない（並び替えると、札が動く途中で止まるため）
  return placed.sort((a, b) => a.card - b.card);
}

const spotStyle = ({ x, y, w }: Spot): CSSProperties => ({
  left: `${x}%`,
  top: `${(y / BOARD_HEIGHT) * 100}%`,
  width: `${w}%`,
  height: `${((w * 1.4) / BOARD_HEIGHT) * 100}%`,
});

export function SpeedGame(props: GameProps) {
  const { view, start, nextRound, choose } = useSpeed(props);
  const { phase, table, round, locked, refused, hint } = view;
  const rival = RIVALS[round];
  const RivalIcon = RIVAL_ICONS[rival.key];
  const next = RIVALS[round + 1];
  const champion = view.wins === RIVALS.length;

  return (
    // 盤が画面の高さに収まるよう幅を絞り、スマホは幅いっぱいに使う。高さの低い横向きの画面では、相手の並びを盤の左に置く
    <div className="mx-auto flex w-full max-w-[max(260px,calc(100dvh_-_18rem))] flex-col gap-2.5 select-none pointer-coarse:max-sm:max-w-none short:max-w-[max(240px,calc(100dvh_-_13rem))] short:gap-1.5 short:landscape:max-w-[calc(100dvh_-_1rem)] short:landscape:flex-row short:landscape:items-start short:landscape:justify-center">
      {/* 今の相手と、勝ち抜く10人の並び */}
      <div className="flex w-full items-center justify-between gap-2 rounded-2xl bg-card px-3 py-2 shadow-sm ring-1 ring-slate-200 short:py-1 short:landscape:w-28 short:landscape:shrink-0 short:landscape:flex-col short:landscape:py-2">
        <span className="flex shrink-0 items-center gap-1.5 text-sm font-extrabold whitespace-nowrap short:landscape:flex-col short:landscape:gap-0">
          <span className="text-xs text-muted-foreground tabular-nums">{round + 1}人目</span>
          {rival.name}
        </span>
        <span
          role="img"
          aria-label={`${RIVALS.length}人中 ${view.wins}人に勝利`}
          className="flex items-center gap-0.5 short:landscape:flex-wrap short:landscape:justify-center short:landscape:gap-1"
        >
          {RIVALS.map(({ key }, i) => {
            const Icon = RIVAL_ICONS[key];
            return (
              <Icon
                key={key}
                className={cn(
                  "size-4 rounded-full",
                  i < view.wins ? "text-emerald-600" : i === round ? "text-rose-600" : "text-slate-300",
                )}
                strokeWidth={2.4}
              />
            );
          })}
        </span>
      </div>

      <div
        data-testid="speed-board"
        data-phase={phase}
        className="@container relative w-full overflow-hidden rounded-3xl bg-[radial-gradient(circle_at_50%_48%,#9f1239,#4c0519)] ring-1 ring-rose-950/40 short:landscape:max-w-[calc(100dvh_-_9.5rem)]"
        style={{ aspectRatio: `100 / ${BOARD_HEIGHT}` }}
      >
        {/* 札の置き場所 */}
        {table.piles.map((cards, pile) => {
          const top = topOf(cards);
          return (
            <span
              key={pile}
              role="img"
              data-testid="speed-pile"
              aria-label={`${pile === 0 ? "左" : "右"}の台札${top !== undefined && !props.paused ? ` ${cardName(top)}` : ""}`}
              style={spotStyle(PILE_SPOT(pile))}
              className="absolute rounded-[10%/7%] border-2 border-dashed border-white/25"
            />
          );
        })}

        {/* 相手の顔。残りの枚数は山の横に出す */}
        <span className="absolute top-[36%] left-[5%] flex w-[15%] flex-col items-center gap-[1cqw] text-white">
          <span className="flex size-[13cqw] items-center justify-center rounded-full bg-white/15 ring-2 ring-white/40">
            <RivalIcon className="size-[8.5cqw]" />
          </span>
          <Count label="のこり" value={remaining(table.rival)} testId="speed-rival-left" />
        </span>
        <span className="absolute top-[41%] right-[3.5%] flex w-[15%] flex-col items-center gap-[2cqw] text-white">
          <span role="img" aria-label={`あと${view.lives}回負けると終わり`} className="flex gap-[0.8cqw]">
            {Array.from({ length: LIVES }, (_, i) => (
              <Heart
                key={i}
                className={cn("size-[5.5cqw]", i < view.lives ? "fill-rose-400 text-rose-200" : "text-white/35")}
                strokeWidth={2.4}
              />
            ))}
          </span>
          <Count label="あなた" value={remaining(table.player)} testId="speed-player-left" />
        </span>

        {placeCards(table).map(({ card, spot, faceUp, z, tilt }) => {
          const slot = table.player.hand.indexOf(card);
          return (
            <div
              key={card}
              className="pointer-events-none absolute transition-[left,top,width,height,rotate] duration-150 ease-out motion-reduce:transition-none"
              style={{ ...spotStyle(spot), zIndex: z, rotate: `${tilt}deg` }}
            >
              <div
                key={refused && refused.slot === slot ? refused.count : "still"}
                className={cn(
                  "size-full rounded-[10%/7%] transition-opacity",
                  slot >= 0 && locked && "opacity-45",
                  slot >= 0 && refused?.slot === slot && "animate-shake motion-reduce:animate-none",
                  slot >= 0 &&
                    hint === slot &&
                    "animate-[shake_500ms_ease-in-out_infinite_alternate] ring-[1cqw] ring-amber-300 motion-reduce:animate-none",
                )}
              >
                {/* 止めている間に考えられないよう、一時停止中は札をふせる */}
                <PlayingCard card={card} faceUp={faceUp && !props.paused && phase !== "ready"} />
              </div>
            </div>
          );
        })}

        {/* 手札を押すところ。札は台札へ動くので、押す場所は別に固定しておく */}
        {Array.from({ length: HAND_SIZE }, (_, slot) => {
          const card = table.player.hand[slot];
          const { x, y, w } = PLAYER_SPOT(slot);
          return (
            <button
              key={slot}
              type="button"
              data-testid="speed-slot"
              disabled={phase !== "playing" || card === null}
              aria-label={`手札 ${slot + 1}枚目${card !== null && phase === "playing" && !props.paused ? ` ${cardName(card)}` : ""}`}
              // 押した瞬間に出す（クリックより速い）。クリックはキーボードで押したときだけ受け取る
              onPointerDown={(event) => {
                if (event.isPrimary && event.button === 0) choose(slot);
              }}
              onClick={(event) => {
                if (event.detail === 0) choose(slot);
              }}
              // マウスで押したあとにフォーカスが残らないようにする
              onMouseDown={(event) => event.preventDefault()}
              className="absolute z-[100] cursor-pointer touch-manipulation rounded-[10%/7%] outline-offset-2 [-webkit-touch-callout:none] focus-visible:outline-3 focus-visible:outline-amber-300 disabled:cursor-default"
              style={{
                left: `${x - 0.5}%`,
                top: `${((y - 2) / BOARD_HEIGHT) * 100}%`,
                width: `${w + 1}%`,
                bottom: 0,
              }}
            />
          );
        })}

        {locked && phase === "playing" && (
          <span className="pointer-events-none absolute inset-x-0 bottom-[11%] z-[110] flex justify-center pr-[17%]">
            <span className="flex items-center gap-1 rounded-full bg-slate-950/85 px-[4cqw] py-[1.5cqw] text-[5cqw] font-extrabold text-amber-300">
              <Hand className="size-[5.5cqw]" />
              お手つき！
            </span>
          </span>
        )}

        {phase === "call" && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute inset-0 z-[110] flex flex-col items-center justify-center pb-[5%]"
          >
            <span className="animate-result-pop rounded-full bg-amber-300 px-[7cqw] py-[2.5cqw] text-[9cqw] leading-none font-black text-rose-950 shadow-xl motion-reduce:animate-none">
              せーの！
            </span>
            {!view.opening && (
              <span className="mt-[2cqw] rounded-full bg-slate-950/70 px-[3cqw] py-[1cqw] text-[4cqw] font-bold text-white">
                どちらも出せないので、めくります
              </span>
            )}
          </div>
        )}

        {phase === "ready" && (
          <Overlay>
            <span className="text-lg font-extrabold whitespace-nowrap short:text-base">相手より先に出し切ろう</span>
            <span className="text-sm text-muted-foreground short:text-xs">
              まん中の札と<strong className="text-foreground">数字が1つ違い</strong>の札をどんどん出そう。KとAもつながる
            </span>
            <Button type="button" size="lg" className="w-full" onClick={start}>
              <Play className="size-4 fill-current" />
              スタート
            </Button>
          </Overlay>
        )}

        {phase === "won" && next && (
          <Overlay pop>
            <span className="text-xl font-extrabold whitespace-nowrap text-primary short:text-base">
              {rival.name}に勝った！
            </span>
            <span className="text-sm font-bold text-emerald-600 tabular-nums">
              ボーナス +{view.bonus.toLocaleString()}
              <span className="ml-1.5 text-xs text-muted-foreground">相手の残り {remaining(table.rival)}枚</span>
            </span>
            <Button type="button" size="lg" className="w-full" onClick={nextRound}>
              <Play className="size-4 fill-current" />
              次は{next.name}
            </Button>
          </Overlay>
        )}

        {phase === "lost" && (
          <Overlay pop>
            <span className="text-xl font-extrabold whitespace-nowrap text-primary short:text-base">
              {rival.name}に負けた…
            </span>
            <span className="text-sm text-muted-foreground short:text-xs">もう1回だけ挑戦できます</span>
            <Button type="button" size="lg" className="w-full" onClick={nextRound}>
              <Play className="size-4 fill-current" />
              もう一度勝負
            </Button>
          </Overlay>
        )}

        {phase === "over" && (
          <Overlay pop>
            <span
              className={cn(
                "flex items-center gap-1.5 text-xl font-extrabold whitespace-nowrap short:text-base",
                champion ? "text-amber-600" : "text-primary",
              )}
            >
              {champion && <Trophy className="size-6" />}
              {champion ? "10人全員に勝利！" : `${rival.name}に負けた…`}
            </span>
            <span className="text-sm font-bold text-emerald-600 tabular-nums">勝ち抜き {view.wins}人</span>
            <span className="text-xl font-extrabold tabular-nums">{view.score.toLocaleString()} 点</span>
          </Overlay>
        )}
      </div>
    </div>
  );
}

function Count({ label, value, testId }: { label: string; value: number; testId: string }) {
  return (
    <span className="flex flex-col items-center leading-none">
      <span className="text-[3.2cqw] font-bold text-white/80">{label}</span>
      <span data-testid={testId} className="mt-[1cqw] text-[7.5cqw] font-black tabular-nums">
        {value}
      </span>
    </span>
  );
}

function Overlay({ children, pop }: { children: React.ReactNode; pop?: boolean }) {
  return (
    <div
      aria-live="polite"
      className="absolute inset-0 z-[120] flex items-center justify-center bg-rose-950/45 p-4 short:p-2"
    >
      <div
        className={cn(
          "flex w-full max-w-xs flex-col items-center gap-2 rounded-3xl bg-background px-5 py-4 text-center shadow-2xl short:gap-1.5 short:px-4 short:py-3",
          pop && "animate-result-pop motion-reduce:animate-none",
        )}
      >
        {children}
      </div>
    </div>
  );
}
