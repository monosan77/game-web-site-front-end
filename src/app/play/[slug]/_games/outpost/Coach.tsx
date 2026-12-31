import { Hand } from "lucide-react";
import { useEffect, useRef, type RefObject } from "react";
import { Sprite } from "@/app/play/[slug]/_games/outpost/Sprite";
import type { TowerKind } from "@/app/play/[slug]/_games/outpost/towers";
import type { useBattle } from "@/app/play/[slug]/_games/outpost/useBattle";

type DemoProps = {
  // 運んで見せる砲台（カードのいちばん左）
  kind: TowerKind;
  // お手本を出す場所（戦場の画面全体）
  rootRef: RefObject<HTMLElement | null>;
  boardRef: RefObject<HTMLElement | null>;
  spotAt: ReturnType<typeof useBattle>["spotAt"];
};

const LENGTH = 2600;

// 砲台のカードから区画まで、指でドラッグするお手本を繰り返す。動きを減らす設定では、文字の案内だけにする
export function DragDemo({ kind, rootRef, boardRef, spotAt }: DemoProps) {
  const handRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let animation: Animation | undefined;
    const run = () => {
      const [root, board, hand] = [rootRef.current, boardRef.current, handRef.current];
      const card = root?.querySelector('[data-testid="outpost-build"]');
      const spot = spotAt();
      if (!root || !board || !hand || !card || !spot) return;
      // 見る場所を動かしていることがあるので、毎回測りなおす
      const origin = root.getBoundingClientRect();
      const from = card.getBoundingClientRect();
      const map = board.getBoundingClientRect();
      const start = `translate(${from.left + from.width / 2 - origin.left}px, ${from.top + from.height * 0.45 - origin.top}px)`;
      const end = `translate(${map.left + spot.x - origin.left}px, ${map.top + spot.y - origin.top}px)`;
      animation = hand.animate(
        [
          { transform: `${start} scale(1.25)`, opacity: 0, offset: 0 },
          { transform: `${start} scale(1.25)`, opacity: 1, offset: 0.1 },
          { transform: `${start} scale(1)`, opacity: 1, offset: 0.22, easing: "ease-in-out" },
          { transform: `${end} scale(1)`, opacity: 1, offset: 0.7 },
          { transform: `${end} scale(1.25)`, opacity: 1, offset: 0.8 },
          { transform: `${end} scale(1.25)`, opacity: 0, offset: 0.95 },
          { transform: `${end} scale(1.25)`, opacity: 0, offset: 1 },
        ],
        { duration: LENGTH },
      );
    };
    const first = setTimeout(run, 700);
    const timer = setInterval(run, LENGTH + 700);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      animation?.cancel();
    };
  }, [rootRef, boardRef, spotAt]);
  return (
    <span ref={handRef} aria-hidden className="pointer-events-none absolute top-0 left-0 z-20 opacity-0">
      <Sprite tower={kind} className="absolute -top-12 -left-8 size-16" />
      <Hand
        className="relative -mt-1 -ml-4 size-11 fill-[#fff4e2] text-[#1b1a18] drop-shadow-[0_3px_6px_rgb(0_0_0/0.6)]"
        strokeWidth={1.5}
      />
    </span>
  );
}
