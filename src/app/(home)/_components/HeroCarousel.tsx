"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

export type HeroSlide = {
  // 点・「次へ」の読み上げに使う名前
  name: string;
  content: React.ReactNode;
  // ループのために前後に置く写しの中身。見出し（h1・h2）がページに何度も出ないよう、見出しのタグを使わない
  copyContent: React.ReactNode;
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
// - それより狭い幅: desktopOnly のスライドを出さず、残りを画面いっぱいの幅で並べる。指で横に動かすか、下の点で切り替える。
//   読んでいる途中で動くと読みにくいため、自動では切り替えない
// - 自動で切り替えるのは PC の幅だけ。マウスを乗せている間・キーボードで中を選んでいる間・一時停止中は止める。
//   動きを減らす設定の人には、自動で切り替えない
// ループ: スライドの並びを3つ続けて置き（写し・本物・写し）、真ん中の並びを見せる。
// 最初のスライドの左には最後のスライドが、最後のスライドの右には最初のスライドが見える。
// 真ん中の並びの外へ動き終わったら、動きを付けずに真ん中の並びの同じスライドへ戻す
const COPIES = 3;
export function HeroCarousel({ slides, arts }: HeroCarouselProps) {
  const rootRef = useRef<HTMLElement>(null);
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const reducedMotion = useMediaQuery(REDUCED_MOTION_QUERY);
  const count = slides.length;

  // 並び全体（COPIES 回くり返した中）での位置。ふだんは真ん中の並び（count..2*count-1）にある
  const [pos, setPos] = useState(count);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  // 狭い幅で見えているスライド（narrowSlides の中の番号）。横のスクロールの位置から決める
  const trackRef = useRef<HTMLDivElement>(null);
  const [narrowIndex, setNarrowIndex] = useState(0);
  const narrowSlides = slides.filter((slide) => !slide.desktopOnly);

  const current = pos % count;
  const next = (current + 1) % count;
  const prev = (current + count - 1) % count;

  // ページ内の移動でホームに来たときは、HeroSection のスクリプトが動かないため、ここで絵を選ぶ（描く前に）
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (root && !root.dataset.art) {
      root.dataset.art = arts[Math.floor(Math.random() * arts.length)];
    }
  }, [arts]);

  // 続けて押されても並びの外（何もないところ）へは出ない
  const lastPos = count * COPIES - 1;
  const goNext = useCallback(() => {
    setAnimate(true);
    setPos((p) => Math.min(p + 1, lastPos));
  }, [lastPos]);

  const goPrev = useCallback(() => {
    setAnimate(true);
    setPos((p) => Math.max(p - 1, 0));
  }, []);

  const goTo = useCallback(
    (index: number) => {
      setAnimate(true);
      setPos(count + index);
    },
    [count],
  );

  // 狭い幅: 点を押したスライドまで横にスクロールする（スライドは画面と同じ幅）
  const scrollToNarrow = (index: number) => {
    const track = trackRef.current;
    track?.scrollTo({ left: track.clientWidth * index, behavior: reducedMotion ? "auto" : "smooth" });
  };

  // 真ん中の並びの外へ動き終わったら、動きを付けずに真ん中の並びの同じスライドへ戻す
  useEffect(() => {
    if (pos >= count && pos < count * 2) return;
    const id = window.setTimeout(() => {
      setAnimate(false);
      setPos(count + (pos % count));
    }, SLIDE_MS);
    return () => window.clearTimeout(id);
  }, [pos, count]);

  const autoPlay = isDesktop && !reducedMotion && !paused && !hovered && !focused && count > 1;
  useEffect(() => {
    if (!autoPlay) return;
    const id = window.setTimeout(goNext, AUTO_MS);
    return () => window.clearTimeout(id);
  }, [autoPlay, pos, goNext]);

  const items = Array.from({ length: COPIES }, (_, copy) => slides.map((slide) => ({ slide, copy }))).flat();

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
      className="group/hero @container w-full overflow-hidden bg-[#0b0d14] lg:pt-6 lg:pb-2 lg:[--pad:max(24px,calc((100cqw_-_1232px)/2))] lg:[--w:min(1060px,calc(100cqw_-_198px))]"
    >
      <div className="relative lg:h-[520px]">
        <div
          ref={trackRef}
          onScroll={(e) => {
            const { scrollLeft, clientWidth } = e.currentTarget;
            if (!isDesktop && clientWidth > 0) setNarrowIndex(Math.round(scrollLeft / clientWidth));
          }}
          style={{ "--i": pos } as React.CSSProperties}
          className={cn(
            "flex max-lg:snap-x max-lg:snap-mandatory max-lg:overflow-x-auto max-lg:overscroll-x-contain max-lg:[scrollbar-width:none] lg:absolute lg:inset-y-0 lg:left-(--pad) lg:gap-6 lg:[transform:translateX(calc(var(--i)*-1*(var(--w)_+_24px)))]",
            animate && "lg:transition-transform lg:duration-[600ms] lg:ease-[cubic-bezier(.4,0,.2,1)]",
            "motion-reduce:transition-none",
          )}
        >
          {items.map(({ slide, copy }, i) => {
            // 写し（真ん中以外の並び）は、読み上げにも出さない
            const isCopy = copy !== 1;
            const isCurrent = i === pos;
            return (
              <div
                key={`${copy}-${slide.name}`}
                aria-roledescription="slide"
                aria-label={isCopy ? undefined : `${(i % count) + 1} / ${count}: ${slide.name}`}
                aria-hidden={isCopy || (isDesktop && !isCurrent) ? true : undefined}
                // PC の幅では、左右に見えているスライドの中のリンクにフォーカスが行かないようにする
                inert={isCopy || (isDesktop && !isCurrent)}
                className={cn(
                  "relative w-full shrink-0 max-lg:snap-center max-lg:snap-always lg:h-full lg:w-(--w) lg:overflow-hidden lg:rounded-3xl",
                  (slide.desktopOnly || isCopy) && "max-lg:hidden",
                  slide.className,
                )}
              >
                {isCopy ? slide.copyContent : slide.content}
              </div>
            );
          })}
        </div>

        {/* 左に見えている前のスライド。広い画面（左の余白が広いとき）だけ押せるようにする */}
        <button
          type="button"
          onClick={goPrev}
          aria-label={`前へ: ${slides[prev].name}`}
          className="absolute inset-y-0 left-0 hidden w-[calc(var(--pad)_-_24px)] cursor-pointer items-center justify-center bg-gradient-to-l from-[#0b0d14]/20 to-[#0b0d14]/75 text-white @min-[1440px]:flex"
        >
          <span className="flex size-11 items-center justify-center rounded-full border border-white/30 bg-white/10 transition-colors group-hover/hero:bg-white/20">
            <ChevronLeft size={18} />
          </span>
        </button>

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

      {/* 狭い幅の点 */}
      {narrowSlides.length > 1 && (
        <div className="flex items-center justify-center lg:hidden">
          {narrowSlides.map((slide, i) => (
            <SlideDot key={slide.name} name={slide.name} active={i === narrowIndex} onClick={() => scrollToNarrow(i)} />
          ))}
        </div>
      )}

      {/* PC の幅の点と一時停止（スライドの外に置き、絵の明るさに左右されないようにする） */}
      <div className="ml-(--pad) hidden w-(--w) items-center justify-center lg:flex">
        {slides.map((slide, i) => (
          <SlideDot key={slide.name} name={slide.name} active={i === current} onClick={() => goTo(i)} />
        ))}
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

// スライドを選ぶ点。見た目は小さく、押せる範囲は 44px にする
function SlideDot({ name, active, onClick }: { name: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={name}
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
}
