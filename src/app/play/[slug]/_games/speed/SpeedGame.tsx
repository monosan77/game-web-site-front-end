"use client";

import { Cat, Check, Dog, Hand, Rabbit, Star, Trophy, Turtle, Zap, type LucideIcon } from "lucide-react";
import { useCallback, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useStoredState } from "@/app/play/[slug]/_hooks/useStoredState";
import { PlayingCard } from "@/app/play/[slug]/_games/PlayingCard";
import { type Card, cardName } from "@/app/play/[slug]/_games/playingCards";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { CLEARED_KEY, HAND_SIZE, STAGES, type StageKey } from "@/app/play/[slug]/_games/speed/constants";
import { remaining, topOf, type Table } from "@/app/play/[slug]/_games/speed/logic";
import { useSpeed } from "@/app/play/[slug]/_games/speed/useSpeed";

const STAGE_LOOKS: Record<StageKey, { icon: LucideIcon; color: string }> = {
  turtle: { icon: Turtle, color: "bg-emerald-500" },
  dog: { icon: Dog, color: "bg-sky-500" },
  cat: { icon: Cat, color: "bg-amber-500" },
  rabbit: { icon: Rabbit, color: "bg-rose-500" },
  zap: { icon: Zap, color: "bg-violet-600" },
};

// 札の位置と幅。x・w は盤の幅、y は盤の高さを 100 とした値。
// anchor は y を札の上・まん中・下のどこに合わせるか（盤の高さが変わっても、上下の端からの間をそろえる）
type Spot = { x: number; y: number; w: number; anchor: "top" | "middle" | "bottom" };
// 縦長の画面（tall）と横長の画面（wide）で、並べ方を変える
type Place = { tall: Spot; wide: Spot };

const PLAYER_SPOT = (slot: number): Place => ({
  tall: { x: 1.7 + slot * 24.4, y: 98, w: 23.4, anchor: "bottom" },
  wide: { x: 17.5 + slot * 16.5, y: 97, w: 15.5, anchor: "bottom" },
});
const PLAYER_STOCK: Place = {
  tall: { x: 82, y: 41, w: 14, anchor: "middle" },
  wide: { x: 86, y: 97, w: 11, anchor: "bottom" },
};
const RIVAL_SPOT = (slot: number): Place => ({
  tall: { x: 21.5 + slot * 19.3, y: 2, w: 18, anchor: "top" },
  wide: { x: 27.5 + slot * 11.5, y: 3, w: 10.5, anchor: "top" },
});
const RIVAL_STOCK: Place = {
  tall: { x: 3, y: 2, w: 15, anchor: "top" },
  wide: { x: 3, y: 3, w: 10, anchor: "top" },
};
const PILE_SPOT = (pile: number): Place => ({
  tall: { x: pile === 0 ? 23 : 51, y: 45, w: 26, anchor: "middle" },
  wide: { x: pile === 0 ? 34.5 : 51, y: 45, w: 14.5, anchor: "middle" },
});

const topOfSpot = ({ y, w, anchor }: Spot) => {
  const shift = { top: 0, middle: 0.7, bottom: 1.4 }[anchor];
  return `calc(${y}cqh - ${(w * shift).toFixed(2)}cqw)`;
};
// 両方の並べ方を CSS 変数で渡し、画面の向きで切り替える
const placeStyle = ({ tall, wide }: Place) =>
  ({
    "--x": `${tall.x}cqw`,
    "--y": topOfSpot(tall),
    "--w": `${tall.w}cqw`,
    "--wide-x": `${wide.x}cqw`,
    "--wide-y": topOfSpot(wide),
    "--wide-w": `${wide.w}cqw`,
  }) as CSSProperties;
const PLACE_CLASS =
  "absolute top-(--y) left-(--x) aspect-[5/7] w-(--w) landscape:top-(--wide-y) landscape:left-(--wide-x) landscape:w-(--wide-w)";

type Placed = { card: Card; place: Place; faceUp: boolean; z: number; tilt: number };

// 札ごとに決まった、台札の上での少しの傾き（手で置いたように見せる）
const tiltOf = (card: Card) => ((card * 37) % 11) - 5;

function placeCards({ player, rival, piles }: Table): Placed[] {
  const placed: Placed[] = [];
  const stock = (cards: Card[], place: Place) =>
    cards.forEach((card, i) => placed.push({ card, place, faceUp: false, z: i, tilt: 0 }));
  const hand = (cards: (Card | null)[], placeOf: (slot: number) => Place) =>
    cards.forEach((card, slot) => {
      if (card !== null) placed.push({ card, place: placeOf(slot), faceUp: true, z: 30, tilt: 0 });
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
        place: PILE_SPOT(p),
        faceUp: true,
        z: 40 + Math.max(0, pile.length - 3) + i,
        tilt: tiltOf(card),
      }),
    ),
  );
  // 番号順に並べて、要素の並びを変えない（並び替えると、札が動く途中で止まるため）
  return placed.sort((a, b) => a.card - b.card);
}

export function SpeedGame(props: GameProps) {
  const [cleared, setCleared] = useStoredState<number[]>(CLEARED_KEY, []);
  const onWin = useCallback(
    (stage: number) => setCleared((list) => (list.includes(stage) ? list : [...list, stage])),
    [setCleared],
  );
  const { view, start, choose } = useSpeed(props, onWin);
  const { phase, table, stage, locked, refused, hint, bonus } = view;
  const rival = STAGES[stage];
  const { icon: RivalIcon, color } = STAGE_LOOKS[rival.key];

  return (
    // 縦長の画面では幅いっぱいに、残りの高さも使って広げる。横長の画面では、高さに収まるいちばん大きな横長の盤にする
    // （--rest はヘッダー・スコア・操作説明の高さ）
    <div className="@container mx-auto w-full max-w-[calc((100dvh_-_var(--rest))/1.15)] select-none [--rest:15rem] max-sm:max-w-none max-sm:portrait:-mx-2 max-sm:portrait:w-auto sm:[--rest:17rem] short:[--rest:10rem] landscape:max-w-[min(100%,calc((100dvh_-_var(--rest))*1.5))]">
      <div
        data-testid="speed-board"
        data-phase={phase}
        // isolate: 盤の中の重なり順（z-index）を外に出さない。ないと、勝ち負けの表示が結果の画面より手前に出る
        className="relative isolate h-[clamp(112cqw,calc(100dvh_-_var(--rest)),142cqw)] w-full overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_45%,#9f1239,#4c0519)] ring-1 ring-rose-950/40 [container-type:size] landscape:h-[66.6cqw]"
      >
        {phase === "select" ? (
          <StageSelect cleared={cleared} onSelect={start} />
        ) : (
          <>
            {/* 札の置き場所 */}
            {table.piles.map((cards, pile) => {
              const top = topOf(cards);
              return (
                <span
                  key={pile}
                  role="img"
                  data-testid="speed-pile"
                  aria-label={`${pile === 0 ? "左" : "右"}の台札${top !== undefined && !props.paused ? ` ${cardName(top)}` : ""}`}
                  style={placeStyle(PILE_SPOT(pile))}
                  className={cn(PLACE_CLASS, "rounded-[10%/7%] border-2 border-dashed border-white/25")}
                />
              );
            })}

            {/* 相手の顔と残りの枚数 */}
            <span className="absolute top-[45cqh] left-[2cqw] flex w-[18cqw] -translate-y-1/2 flex-col items-center gap-[1.2cqw] text-white landscape:left-[10cqw] landscape:w-[16cqw] landscape:gap-[0.6cqw]">
              <span
                className={cn(
                  "flex size-[14cqw] items-center justify-center rounded-full ring-2 ring-white/60 landscape:size-[8cqw]",
                  color,
                )}
              >
                <RivalIcon className="size-[9cqw] landscape:size-[5.2cqw]" />
              </span>
              <Count label={rival.name} value={remaining(table.rival)} testId="speed-rival-left" />
            </span>
            <span className="absolute top-[calc(41cqh_+_11.5cqw)] left-[80cqw] flex w-[18cqw] flex-col items-center text-white landscape:top-[45cqh] landscape:left-[74cqw] landscape:w-[16cqw] landscape:-translate-y-1/2">
              <Count label="あなた" value={remaining(table.player)} testId="speed-player-left" />
            </span>

            {placeCards(table).map(({ card, place, faceUp, z, tilt }) => {
              const slot = table.player.hand.indexOf(card);
              return (
                <div
                  key={card}
                  className={cn(
                    PLACE_CLASS,
                    "pointer-events-none transition-[left,top,width,rotate] duration-150 ease-out motion-reduce:transition-none",
                  )}
                  style={{ ...placeStyle(place), zIndex: z, rotate: `${tilt}deg` }}
                >
                  <div
                    key={refused && refused.slot === slot ? refused.count : "still"}
                    className={cn(
                      "absolute inset-0 rounded-[10%/7%] transition-opacity",
                      slot >= 0 && locked && "opacity-45",
                      slot >= 0 && refused?.slot === slot && "animate-shake motion-reduce:animate-none",
                      slot >= 0 &&
                        hint === slot &&
                        "animate-[shake_500ms_ease-in-out_infinite_alternate] ring-4 ring-amber-300 motion-reduce:animate-none",
                    )}
                  >
                    {/* 止めている間に考えられないよう、一時停止中は札をふせる */}
                    <PlayingCard card={card} faceUp={faceUp && !props.paused} />
                  </div>
                </div>
              );
            })}

            {/* 手札を押すところ。札は台札へ動くので、押す場所は別に固定しておく */}
            {Array.from({ length: HAND_SIZE }, (_, slot) => {
              const card = table.player.hand[slot];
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
                  className={cn(
                    PLACE_CLASS,
                    "z-[100] cursor-pointer touch-manipulation rounded-[10%/7%] outline-offset-2 [-webkit-touch-callout:none] focus-visible:outline-3 focus-visible:outline-amber-300 disabled:cursor-default",
                  )}
                  style={placeStyle(PLAYER_SPOT(slot))}
                />
              );
            })}

            {locked && phase === "playing" && (
              <span className="pointer-events-none absolute inset-x-0 bottom-[12cqw] z-[110] flex justify-center landscape:bottom-[7cqw]">
                <span className="flex items-center gap-1 rounded-full bg-slate-950/85 px-[4cqw] py-[1.5cqw] text-[5.5cqw] font-extrabold text-amber-300 landscape:px-[2.5cqw] landscape:py-[1cqw] landscape:text-[3.4cqw]">
                  <Hand className="size-[1.1em]" />
                  お手つき！
                </span>
              </span>
            )}

            {phase === "call" && (
              <div
                aria-live="polite"
                className="pointer-events-none absolute inset-x-0 top-[45cqh] z-[110] flex -translate-y-1/2 flex-col items-center"
              >
                <span className="animate-result-pop rounded-full bg-amber-300 px-[7cqw] py-[2.5cqw] text-[10cqw] leading-none font-black text-rose-950 shadow-xl motion-reduce:animate-none landscape:px-[4.5cqw] landscape:py-[1.6cqw] landscape:text-[6cqw]">
                  せーの！
                </span>
                {!view.opening && (
                  <span className="mt-[2cqw] rounded-full bg-slate-950/75 px-[3cqw] py-[1cqw] text-[4cqw] font-bold text-white landscape:mt-[1cqw] landscape:px-[2cqw] landscape:py-[0.6cqw] landscape:text-[2.4cqw]">
                    どちらも出せません
                  </span>
                )}
              </div>
            )}

            {phase === "over" && (
              <div
                aria-live="polite"
                className="absolute inset-0 z-[120] flex items-center justify-center bg-rose-950/45 p-4 short:p-2"
              >
                <div className="flex animate-result-pop flex-col items-center gap-1.5 rounded-3xl bg-background px-8 py-5 text-center whitespace-nowrap shadow-2xl short:gap-1 short:px-6 short:py-3 motion-reduce:animate-none">
                  <span
                    className={cn(
                      "flex items-center gap-2 text-2xl font-extrabold short:text-xl",
                      bonus ? "text-amber-600" : "text-primary",
                    )}
                  >
                    {bonus && <Trophy className="size-6" />}
                    {rival.name}に{bonus ? "勝った！" : "負けた…"}
                  </span>
                  <span className="text-sm font-bold text-muted-foreground tabular-nums">
                    {bonus
                      ? `相手の残り ${bonus.left}枚 ・ ボーナス +${bonus.total.toLocaleString()}`
                      : `あと ${remaining(table.player)}枚だった`}
                  </span>
                  <span className="text-2xl font-extrabold tabular-nums short:text-xl">
                    {view.score.toLocaleString()} 点
                  </span>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// 難易度（相手）を選ぶ画面。押すとすぐに始まる
function StageSelect({ cleared, onSelect }: { cleared: number[]; onSelect: (stage: number) => void }) {
  return (
    <div className="absolute inset-0 flex flex-col gap-[3cqh] p-[4cqw] landscape:p-[2.5cqw]">
      <div className="flex flex-col items-center gap-1 text-center text-white">
        <span className="text-xl font-extrabold short:text-lg">相手を選んでスタート</span>
        <span className="text-sm whitespace-nowrap text-white/85 max-sm:text-[13px] short:text-xs">
          <strong className="text-amber-300">数字が1つ違い</strong>の札を出して、先になくせば勝ち
        </span>
      </div>
      <div className="grid min-h-0 flex-1 grid-rows-5 gap-[2cqh] landscape:grid-cols-5 landscape:grid-rows-1 landscape:gap-[1.6cqw]">
        {STAGES.map(({ key, name, label }, stage) => {
          const { icon: Icon, color } = STAGE_LOOKS[key];
          return (
            <button
              key={key}
              type="button"
              data-testid="speed-stage"
              aria-label={`${label}（${name}）${cleared.includes(stage) ? " 勝利済み" : ""}`}
              onClick={() => onSelect(stage)}
              className="relative flex min-h-0 cursor-pointer touch-manipulation items-center gap-[4cqw] rounded-2xl bg-white px-[4cqw] text-slate-900 shadow-lg transition-transform outline-offset-2 hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-amber-300 active:scale-[0.98] landscape:flex-col landscape:justify-center landscape:gap-[1.4cqw] landscape:px-1"
            >
              <span
                className={cn(
                  "flex aspect-square h-[72%] max-h-16 shrink-0 items-center justify-center rounded-full text-white landscape:h-auto landscape:max-h-none landscape:w-[58%]",
                  color,
                )}
              >
                <Icon className="size-[62%]" />
              </span>
              <span className="flex flex-col items-start leading-tight landscape:items-center">
                <span className="text-lg font-extrabold whitespace-nowrap landscape:text-[clamp(10px,3cqw,22px)]">
                  {label}
                </span>
                <span className="text-sm text-slate-600 landscape:text-[clamp(10px,2.1cqw,15px)]">{name}</span>
              </span>
              <span className="ml-auto flex shrink-0 landscape:ml-0" aria-hidden>
                {STAGES.map((_, i) => (
                  <Star
                    key={i}
                    className={cn(
                      "size-4 landscape:size-[clamp(8px,2.2cqw,16px)]",
                      i <= stage ? "fill-amber-400 text-amber-400" : "fill-slate-200 text-slate-200",
                    )}
                  />
                ))}
              </span>
              {cleared.includes(stage) && (
                <span className="absolute -top-1.5 -right-1 flex landscape:top-1.5 landscape:right-1/2 landscape:translate-x-1/2 items-center gap-0.5 rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-extrabold text-white shadow">
                  <Check className="size-3" strokeWidth={3} />
                  勝利
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Count({ label, value, testId }: { label: ReactNode; value: number; testId: string }) {
  return (
    <span className="flex flex-col items-center leading-none">
      <span className="text-[3.6cqw] font-bold whitespace-nowrap text-white/85 landscape:text-[2.1cqw]">{label}</span>
      <span
        data-testid={testId}
        className="mt-[1cqw] text-[9.5cqw] font-black tabular-nums landscape:mt-[0.5cqw] landscape:text-[5.4cqw]"
      >
        {value}
      </span>
    </span>
  );
}
