"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

export type HeroSlide = {
  // 点・「次へ」の読み上げに使う名前
  name: string;
  content: React.ReactNode;
  // PC の幅（lg 以上）でだけ出す（深淵の墓標は PC 推奨のため）
  desktopOnly?: boolean;
  // スライドの背景（文字の色に合わせる）
  className?: string;
};

type HeroCarouselProps = {
  slides: HeroSlide[];
  // 読み込むたびに選ぶ data-art の値（ルートの data-art で中身を出し分ける。HeroSection を参照）
  arts: readonly string[];
};

// 自動で次へ移るまでの時間
const AUTO_MS = 7000;
// 横へ動く時間（CSS の duration-[600ms] と合わせる）
const SLIDE_MS = 600;

const DESKTOP_QUERY = "(min-width: 1024px)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

// ホームのヒーローのスライダー（doc-repo/06-games/abyss/README.md の「ホームからの入口」）。
// - PC の幅: 今のスライドを左に寄せ、右に次のスライドを少し見せる。下に点と小さな一時停止ボタン
// - それより狭い幅: desktopOnly のスライドを出さず、残り（サイトの紹介）を今までのヒーローと同じ形で出す
// - 自動で切り替えるのは PC の幅だけ。マウスを乗せている間・キーボードで中を選んでいる間・一時停止中は止める。
//   動きを減らす設定の人には、自動で切り替えない
// 最後のスライドから最初へ戻るときも右へ動くように、最初のスライドの写しを最後に置き、
// 写しへ動き終わったら、動きを付けずに本物の最初のスライドへ戻す
export function HeroCarousel({ slides, arts }: HeroCarouselProps) {
  const rootRef = useRef<HTMLElement>(null);
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const reducedMotion = useMediaQuery(REDUCED_MOTION_QUERY);
  const count = slides.length;

  // 0..count（count は最初のスライドの写し）
  const [pos, setPos] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const current = pos % count;
  const next = (current + 1) % count;

  // ページ内の移動でホームに来たときは、HeroSection のスクリプトが動かないため、ここで絵を選ぶ（描く前に）
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (root && !root.dataset.art) {
      root.dataset.art = arts[Math.floor(Math.random() * arts.length)];
    }
  }, [arts]);

  const goNext = useCallback(() => {
    setAnimate(true);
    setPos((p) => (p >= count ? 1 : p + 1));
  }, [count]);

  const goTo = useCallback((index: number) => {
    setAnimate(true);
    setPos(index);
  }, []);

  // 写しへ動き終わったら、本物の最初のスライドへ戻す
  useEffect(() => {
    if (pos !== count) return;
    const id = window.setTimeout(() => {
      setAnimate(false);
      setPos(0);
    }, SLIDE_MS);
    return () => window.clearTimeout(id);
  }, [pos, count]);

  const autoPlay = isDesktop && !reducedMotion && !paused && !hovered && !focused && count > 1;
  useEffect(() => {
    if (!autoPlay) return;
    const id = window.setTimeout(goNext, AUTO_MS);
    return () => window.clearTimeout(id);
  }, [autoPlay, pos, goNext]);

  const items = [...slides, slides[0]];

  return (
    <section
      ref={rootRef}
      aria-roledescription="carousel"
      aria-label="注目のゲーム"
      // data-art は表示の前にスクリプトが入れる（サーバーの HTML にはない）
      suppressHydrationWarning
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
      className="group/hero @container w-full overflow-hidden lg:bg-[#0b0d14] lg:pt-6 lg:pb-2 lg:[--pad:max(24px,calc((100cqw_-_1232px)/2))] lg:[--w:min(1060px,calc(100cqw_-_198px))]"
    >
      <div className="relative lg:h-[520px]">
        <div
          style={{ "--i": pos } as React.CSSProperties}
          className={cn(
            "flex lg:absolute lg:inset-y-0 lg:left-(--pad) lg:gap-6 lg:[transform:translateX(calc(var(--i)*-1*(var(--w)_+_24px)))]",
            animate && "lg:transition-transform lg:duration-[600ms] lg:ease-[cubic-bezier(.4,0,.2,1)]",
            "motion-reduce:transition-none",
          )}
        >
          {items.map((slide, i) => {
            const isClone = i === count;
            const isCurrent = i === pos;
            return (
              <div
                key={isClone ? "clone" : slide.name}
                aria-roledescription="slide"
                aria-label={isClone ? undefined : `${(i % count) + 1} / ${count}: ${slide.name}`}
                aria-hidden={isClone || (isDesktop && !isCurrent) ? true : undefined}
                // PC の幅では、見えている次のスライドの中のリンクにフォーカスが行かないようにする
                inert={isDesktop && !isCurrent}
                className={cn(
                  "relative w-full shrink-0 lg:h-full lg:w-(--w) lg:overflow-hidden lg:rounded-3xl",
                  (slide.desktopOnly || isClone) && "max-lg:hidden",
                  slide.className,
                )}
              >
                {slide.content}
              </div>
            );
          })}
        </div>

        {/* 右に見えている次のスライド。押すと次へ移る */}
        <button
          type="button"
          onClick={goNext}
          aria-label={`次へ: ${slides[next].name}`}
          className="absolute inset-y-0 right-0 left-[calc(var(--pad)_+_var(--w)_+_24px)] hidden cursor-pointer items-center justify-center bg-gradient-to-r from-[#0b0d14]/20 to-[#0b0d14]/75 text-white lg:flex"
        >
          <span className="flex size-11 items-center justify-center rounded-full border border-white/30 bg-white/10 transition-colors group-hover/hero:bg-white/20">
            <ChevronRight size={18} />
          </span>
        </button>
      </div>

      {/* 点と一時停止（スライドの外に置き、絵の明るさに左右されないようにする） */}
      <div className="ml-(--pad) hidden w-(--w) items-center justify-center lg:flex">
        {slides.map((slide, i) => {
          const active = i === current;
          return (
            <button
              key={slide.name}
              type="button"
              onClick={() => goTo(i)}
              aria-label={slide.name}
              aria-current={active ? "true" : undefined}
              className="flex size-11 cursor-pointer items-center justify-center"
            >
              <span
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  active ? "w-6 bg-white/80" : "w-1.5 bg-white/30 hover:bg-white/50",
                )}
              />
            </button>
          );
        })}
        <span aria-hidden="true" className="mx-1.5 h-3 w-px bg-white/15" />
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "自動の切り替えを再開" : "自動の切り替えを一時停止"}
          className="flex size-11 cursor-pointer items-center justify-center text-white/35 transition-colors hover:text-white/70"
        >
          {paused ? <Play size={10} fill="currentColor" /> : <Pause size={10} fill="currentColor" />}
        </button>
      </div>
    </section>
  );
}
