import { memo } from "react";
import { cn } from "@/lib/utils";
import { type Card, SUIT_SYMBOLS, isRed, rankLabel, rankOf, suitOf } from "@/app/play/[slug]/_games/playingCards";

type PlayingCardProps = {
  card: Card;
  faceUp: boolean;
  className?: string;
};

// トランプのカード1枚の見た目（トランプを使うゲームで共通）。大きさは親で決め、文字はカードの幅に合わせて変わる。
// 小さく表示しても読めるよう、絵札の絵は描かず、左上の数字とマーク・中央の大きなマークで見せる
export const PlayingCard = memo(function PlayingCard({ card, faceUp, className }: PlayingCardProps) {
  if (!faceUp) {
    return (
      <div
        className={cn(
          "@container size-full rounded-[10%/7%] border border-blue-800/40 bg-blue-600 p-[7%] shadow-[0_1px_2px_rgba(15,23,42,0.25)]",
          className,
        )}
      >
        <div className="size-full rounded-[6%/4%] border-[3cqw] border-white/35 bg-[repeating-linear-gradient(45deg,rgba(255,255,255,0.14)_0_6%,transparent_6%_12%)]" />
      </div>
    );
  }
  const symbol = SUIT_SYMBOLS[suitOf(card)];
  return (
    <div
      className={cn(
        "@container relative size-full overflow-hidden rounded-[10%/7%] border border-slate-300 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.25)]",
        isRed(card) ? "text-rose-600" : "text-slate-900",
        className,
      )}
    >
      {/* 重ねたときに見える上の帯（カードの高さの3割ほど）に、数字とマークを横に並べる */}
      <div className="absolute top-[5cqw] left-[7cqw] flex items-center gap-[3cqw] leading-none">
        <span className="text-[34cqw] font-extrabold tracking-[-0.06em]">{rankLabel(rankOf(card))}</span>
        <span className="text-[28cqw]">{symbol}</span>
      </div>
      <span className="absolute right-[6cqw] bottom-[2cqw] text-[58cqw] leading-none">{symbol}</span>
    </div>
  );
});
