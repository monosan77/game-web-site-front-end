import { memo } from "react";
import { Crown, Flower2, Swords, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { type Card, SUIT_SYMBOLS, isRed, rankLabel, rankOf, suitOf } from "@/app/play/[slug]/_games/playingCards";

type PlayingCardProps = {
  card: Card;
  faceUp: boolean;
  className?: string;
};

// 絵札（J・Q・K）の中央の飾り
const FACE_ICONS: Record<number, LucideIcon> = { 11: Swords, 12: Flower2, 13: Crown };

// トランプのカード1枚の見た目（トランプを使うゲームで共通）。大きさは親で決め、文字はカードの幅に合わせて変わる。
// 小さく表示しても読めるよう、左上の数字とマーク・右下の大きなマークで見せる。絵札は人物の代わりに、金の枠と飾りを描く
export const PlayingCard = memo(function PlayingCard({ card, faceUp, className }: PlayingCardProps) {
  if (!faceUp) {
    return (
      <div
        className={cn(
          "@container size-full rounded-[10%/7%] border border-blue-950/40 bg-gradient-to-br from-blue-600 to-blue-800 p-[7%] shadow-[0_1px_3px_rgba(0,0,0,0.35)]",
          className,
        )}
      >
        {/* 白い内枠の中に、斜めの格子の柄 */}
        <div className="size-full rounded-[6%/4%] border-[3cqw] border-white/45 bg-[repeating-linear-gradient(45deg,rgba(255,255,255,0.16)_0_5%,transparent_5%_10%),repeating-linear-gradient(-45deg,rgba(255,255,255,0.16)_0_5%,transparent_5%_10%)]" />
      </div>
    );
  }
  const rank = rankOf(card);
  const symbol = SUIT_SYMBOLS[suitOf(card)];
  const red = isRed(card);
  const FaceIcon = FACE_ICONS[rank];
  return (
    <div
      className={cn(
        "@container relative size-full overflow-hidden rounded-[10%/7%] border border-slate-300 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.35)]",
        red ? "text-rose-600" : "text-slate-900",
        className,
      )}
    >
      {/* 重ねたときに見える上の帯（カードの高さの3割ほど）に、数字とマークを横に並べる */}
      <div className="absolute top-[5cqw] left-[7cqw] flex items-center gap-[3cqw] leading-none">
        <span className="text-[34cqw] font-extrabold tracking-[-0.06em]">{rankLabel(rank)}</span>
        <span className="text-[28cqw]">{symbol}</span>
      </div>
      {FaceIcon ? (
        // 絵札: 下の部分に金の枠を描き、飾りとマークを入れる
        <div
          className={cn(
            "absolute inset-x-[9cqw] top-[48cqw] bottom-[9cqw] flex flex-col items-center justify-center gap-[2cqw] rounded-[8cqw] border-[2.5cqw] border-amber-400",
            red ? "bg-rose-50" : "bg-slate-100",
          )}
        >
          <FaceIcon className="size-[38cqw] text-amber-500" strokeWidth={2.4} />
          <span className="text-[26cqw] leading-none">{symbol}</span>
        </div>
      ) : (
        <span
          className={cn(
            "absolute leading-none",
            // A は真ん中に大きく
            rank === 1 ? "right-[18cqw] bottom-[10cqw] text-[72cqw]" : "right-[6cqw] bottom-[2cqw] text-[58cqw]",
          )}
        >
          {symbol}
        </span>
      )}
    </div>
  );
});
