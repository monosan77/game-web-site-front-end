"use client";

import type { CSSProperties } from "react";
import { Bomb, Hammer, Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import {
  ANGRY_SHOW_TIME,
  COLS,
  HIT_SHOW_TIME,
  HOLES,
  LEAVE_TIME,
  MISS_LIMIT,
  RISE_TIME,
} from "@/app/play/[slug]/_games/colorMole/constants";
import {
  HAMMER_COLORS,
  comboRate,
  moleColor,
  type HammerColor,
  type Mole,
} from "@/app/play/[slug]/_games/colorMole/logic";
import { useColorMole, type Popup } from "@/app/play/[slug]/_games/colorMole/useColorMole";

// 色ごとの見た目。色が見分けにくい人のために、印（●▲★）でも見分けられるようにする
const COLOR_STYLES: Record<HammerColor, { name: string; mark: string; fill: string; key: string }> = {
  0: { name: "赤", mark: "●", fill: "#ef4444", key: "A" },
  1: { name: "青", mark: "▲", fill: "#3b82f6", key: "S" },
  2: { name: "黄", mark: "★", fill: "#eab308", key: "D" },
};
const RAINBOW_FILL = "conic-gradient(#ef4444, #eab308, #22c55e, #3b82f6, #a855f7, #ef4444)";

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

// もぐらがどれだけ穴に隠れているか（0: 全部出ている / 1: 全部隠れている）
function hiddenRatio(mole: Mole): number {
  switch (mole.state) {
    case "up":
      return 1 - clamp01(mole.age / RISE_TIME);
    case "leaving":
      return clamp01(mole.stateAge / LEAVE_TIME);
    case "hit":
      return clamp01((mole.stateAge - 0.1) / (HIT_SHOW_TIME - 0.1));
    case "angry":
    case "boom":
      return clamp01((mole.stateAge - (ANGRY_SHOW_TIME - 0.15)) / 0.15);
  }
}

function MoleFigure({ mole }: { mole: Mole }) {
  const hidden = hiddenRatio(mole);
  const style: CSSProperties = { transform: `translateY(${hidden * 105}%)` };

  if (mole.kind === "bomb") {
    return (
      <div className="absolute inset-x-[16%] bottom-0 top-[22%] flex items-end justify-center" style={style}>
        <Bomb
          className={cn("size-full text-slate-900", mole.state === "boom" && "text-orange-500")}
          fill="currentColor"
          strokeWidth={1.5}
        />
      </div>
    );
  }

  const color = moleColor(mole);
  const hat = mole.kind === "rainbow" ? RAINBOW_FILL : COLOR_STYLES[color ?? 0].fill;
  const mark = mole.kind === "rainbow" ? "✦" : COLOR_STYLES[color ?? 0].mark;
  const knocked = mole.state === "hit";
  const angry = mole.state === "angry";
  return (
    <div className={cn("absolute inset-x-[14%] bottom-0 top-[12%]", angry && "animate-shake")} style={style}>
      {/* 体 */}
      <div
        className={cn(
          "absolute inset-x-0 top-[22%] bottom-0 rounded-t-[50%]",
          mole.kind === "chameleon" ? "bg-emerald-600" : "bg-amber-800",
          angry && "bg-rose-700",
          knocked && "scale-y-90",
        )}
      >
        {/* 目 */}
        <div className="absolute inset-x-[22%] top-[22%] flex justify-between text-[0.9em] leading-none font-black text-slate-900">
          {knocked ? (
            <>
              <span>×</span>
              <span>×</span>
            </>
          ) : angry ? (
            <>
              <span>＞</span>
              <span>＜</span>
            </>
          ) : (
            <>
              <span className="size-[0.4em] rounded-full bg-slate-900" />
              <span className="size-[0.4em] rounded-full bg-slate-900" />
            </>
          )}
        </div>
        {/* 鼻と口のまわり */}
        <div className="absolute inset-x-[30%] top-[44%] h-[24%] rounded-full bg-amber-200/80" />
        <div className="absolute left-1/2 top-[44%] size-[0.45em] -translate-x-1/2 rounded-full bg-pink-400" />
      </div>
      {/* 帽子（色と印） */}
      <div
        className="absolute inset-x-[8%] top-0 flex h-[42%] items-center justify-center rounded-t-full border-2 border-white/70 text-[1.1em] font-black text-white shadow-sm"
        style={{ background: hat }}
      >
        <span className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)]">{mark}</span>
      </div>
    </div>
  );
}

// 読み上げ用の、穴の中のようす
function describe(mole: Mole | undefined): string {
  if (!mole || mole.state !== "up") return "空き";
  if (mole.kind === "bomb") return "爆弾";
  if (mole.kind === "rainbow") return "虹のもぐら";
  return `${COLOR_STYLES[moleColor(mole) ?? 0].name}のもぐら`;
}

function PopupText({ popup }: { popup: Popup }) {
  return (
    <span
      className={cn(
        "pointer-events-none absolute top-[6%] left-1/2 z-20 -translate-x-1/2 animate-score-gain rounded-full bg-slate-900/70 px-2 py-0.5 text-[0.8em] font-extrabold whitespace-nowrap motion-reduce:animate-none",
        popup.tone === "bad" ? "text-rose-300" : popup.tone === "great" ? "text-yellow-300" : "text-white",
      )}
    >
      {popup.text}
    </span>
  );
}

export function ColorMoleGame(props: GameProps) {
  const { view, popups, shakeId, handleStart, handleHit, handleHammer } = useColorMole(props);
  const hammer = COLOR_STYLES[view.hammer];
  const lives = MISS_LIMIT - view.misses;
  const rate = comboRate(view.combo);

  return (
    // PC・タブレットでは画面の高さに収まるよう幅を絞り、スマホは幅いっぱいに使う
    <div className="mx-auto flex w-full max-w-[max(280px,calc(100dvh_-_22rem))] flex-col gap-2 pointer-coarse:max-sm:max-w-none">
      <div className="flex items-center justify-between text-sm font-bold">
        <div className="flex items-center gap-1" role="img" aria-label={`のこりミス ${lives}`}>
          {Array.from({ length: MISS_LIMIT }, (_, i) => (
            <Heart key={i} size={20} className={i < lives ? "text-rose-500" : "text-slate-300"} fill="currentColor" />
          ))}
        </div>
        <span className={cn("tabular-nums", view.combo >= 5 ? "text-primary" : "text-muted-foreground")}>
          {view.combo} コンボ（×{rate}）
        </span>
      </div>

      <div
        key={shakeId}
        className={cn(
          "relative isolate w-full rounded-2xl border-4 bg-lime-600 p-2 select-none",
          shakeId > 0 && "animate-shake motion-reduce:animate-none",
        )}
        // 今のハンマーの色を、盤の枠でも見せる
        style={{ borderColor: hammer.fill }}
      >
        <div
          className="grid aspect-square w-full gap-2 text-[clamp(10px,3.4vw,17px)]"
          style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: HOLES }, (_, hole) => {
            const mole = view.moles.find((m) => m.hole === hole);
            return (
              <button
                key={hole}
                type="button"
                aria-label={`穴 ${hole + 1} ${describe(mole)}`}
                disabled={view.phase !== "playing"}
                // 押した瞬間に叩く（離すまで待たない）。キーボードの Enter / Space は click で叩く
                onPointerDown={() => handleHit(hole)}
                onClick={(event) => {
                  if (event.detail === 0) handleHit(hole);
                }}
                className="relative overflow-hidden rounded-xl bg-lime-500/70 outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {/* 穴 */}
                <span className="absolute inset-x-[10%] bottom-[6%] h-[22%] rounded-[50%] bg-amber-950/80" />
                {/* もぐら（穴の縁より下は隠す） */}
                <span className="absolute inset-x-0 top-0 bottom-[17%] overflow-hidden">
                  {mole && <MoleFigure mole={mole} />}
                </span>
                {/* 穴の手前の縁 */}
                <span className="absolute inset-x-[10%] bottom-[6%] h-[11%] rounded-b-[50%] bg-lime-700/80" />
                {popups
                  .filter((popup) => popup.hole === hole)
                  .map((popup) => (
                    <PopupText key={popup.id} popup={popup} />
                  ))}
              </button>
            );
          })}
        </div>

        {view.phase === "ready" && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-foreground/35">
            <div className="flex w-[82%] max-w-xs animate-result-pop flex-col items-center gap-3 rounded-2xl bg-background px-5 py-5 text-center shadow-lg motion-reduce:animate-none">
              <span className="text-lg font-extrabold">同じ色のハンマーで叩こう</span>
              <span className="text-xs leading-relaxed text-muted-foreground">
                下のボタンでハンマーの色を変えて、帽子が同じ色のもぐらを叩きます。違う色で叩く・逃がす・爆弾を叩くとミス。3回ミスで終わり
              </span>
              <Button size="lg" className="w-full" onClick={handleStart} autoFocus>
                スタート
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* ハンマーの色。親指で押しやすいよう大きく */}
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="ハンマーの色">
        {HAMMER_COLORS.map((color) => {
          const style = COLOR_STYLES[color];
          const selected = view.hammer === color;
          return (
            <button
              key={color}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${style.name}のハンマー`}
              onPointerDown={() => handleHammer(color)}
              onClick={(event) => {
                if (event.detail === 0) handleHammer(color);
              }}
              className={cn(
                "flex h-16 items-center justify-center gap-1.5 rounded-2xl text-lg font-extrabold text-white shadow-sm transition-transform outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50",
                selected ? "scale-105 ring-4 ring-foreground/80" : "opacity-60",
              )}
              style={{ background: style.fill }}
            >
              {selected && <Hammer size={22} strokeWidth={2.5} />}
              <span className="text-xl">{style.mark}</span>
              <span>{style.name}</span>
              <span className="hidden text-xs font-bold opacity-80 pointer-fine:inline">{style.key}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
