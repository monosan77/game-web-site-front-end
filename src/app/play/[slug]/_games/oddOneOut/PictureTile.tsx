import type { ReactNode } from "react";
import type { PictureName } from "@/app/play/[slug]/_games/oddOneOut/logic";

type Variant = 0 | 1 | 2 | 3;
const INK = "#334155";
const line = { stroke: INK, strokeWidth: 5, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;

// 絵（100×100 で描く）。v は 0 がふつう、1〜3 が違いのある絵（数が大きいほど違いが細かい）
const DRAW: Record<PictureName, (v: Variant) => ReactNode> = {
  // 1: 口がへの字 / 2: 片目をつぶる / 3: ほっぺが片方ない
  face: (v) => (
    <>
      <circle cx="50" cy="50" r="42" fill="#fcd34d" />
      <circle cx="34" cy="42" r="6" fill={INK} />
      {v === 2 ? <path d="M58 42h16" {...line} /> : <circle cx="66" cy="42" r="6" fill={INK} />}
      <path d={v === 1 ? "M32 70q18 -18 36 0" : "M32 62q18 18 36 0"} {...line} />
      <circle cx="21" cy="56" r="7" fill="#fb7185" />
      {v !== 3 && <circle cx="79" cy="56" r="7" fill="#fb7185" />}
    </>
  ),
  // 1: 向きが反対 / 2: しまが1本ない / 3: 背びれがない
  fish: (v) => (
    <g transform={v === 1 ? "translate(100 0) scale(-1 1)" : undefined}>
      <path d="M66 50 94 28v44z" fill="#0284c7" />
      {v !== 3 && <path d="M34 30q14 -18 28 2z" fill="#0284c7" />}
      <ellipse cx="42" cy="50" rx="36" ry="24" fill="#38bdf8" />
      <circle cx="22" cy="45" r="5" fill={INK} />
      <path d="M44 34v32" {...line} stroke="#e0f2fe" strokeWidth="6" />
      {v !== 2 && <path d="M58 37v26" {...line} stroke="#e0f2fe" strokeWidth="6" />}
    </g>
  ),
  // 短い針の向きがずれる（1: 180° / 2: 90° / 3: 45°）
  clock: (v) => (
    <>
      <circle cx="50" cy="50" r="40" fill="#ffffff" stroke="#f97316" strokeWidth="8" />
      <path d="M50 50V22" {...line} />
      <path d="M50 50h18" {...line} strokeWidth="7" transform={`rotate(${[0, 180, 90, 45][v]} 50 50)`} />
      <circle cx="50" cy="50" r="5" fill={INK} />
    </>
  ),
  // 1: 真ん中の色 / 2: 花びらが5枚 / 3: 葉が片方ない
  flower: (v) => {
    const petals = v === 2 ? 5 : 6;
    return (
      <>
        <path d="M50 50v46" {...line} stroke="#16a34a" />
        <path d="M50 88q-20 2 -26 -14q20 -2 26 14z" fill="#22c55e" />
        {v !== 3 && <path d="M50 88q20 2 26 -14q-20 -2 -26 14z" fill="#22c55e" />}
        {Array.from({ length: petals }, (_, i) => (
          <circle key={i} cx="50" cy="17" r="12" fill="#f472b6" transform={`rotate(${(360 / petals) * i} 50 37)`} />
        ))}
        <circle cx="50" cy="37" r="11" fill={v === 1 ? "#7c3aed" : "#fde047"} />
      </>
    );
  },
  // 1: 耳がない / 2: 目をつぶる / 3: ひげが片方1本
  cat: (v) => (
    <>
      {v !== 1 && <path d="M14 46 18 8 46 26zM86 46 82 8 54 26z" fill="#a78bfa" />}
      <ellipse cx="50" cy="56" rx="40" ry="35" fill="#a78bfa" />
      {v === 2 ? (
        <path d="M28 50h12M60 50h12" {...line} />
      ) : (
        <>
          <circle cx="34" cy="50" r="6" fill={INK} />
          <circle cx="66" cy="50" r="6" fill={INK} />
        </>
      )}
      <path d="M44 62h12l-6 7z" fill="#fb7185" />
      <path d="M4 60 24 64M4 76 24 72M96 60 76 64" {...line} strokeWidth="3.5" />
      {v !== 3 && <path d="M96 76 76 72" {...line} strokeWidth="3.5" />}
    </>
  ),
  // 1: かじったあと / 2: 葉の向き / 3: つやがない
  apple: (v) => (
    <>
      <path d="M50 32q-1 -14 4 -22" {...line} stroke="#92400e" />
      <path
        d="M54 20q10 -16 28 -10q-8 16 -28 10z"
        fill="#22c55e"
        transform={v === 2 ? "translate(106 0) scale(-1 1)" : undefined}
      />
      <path d="M50 34q-16 -10 -30 0q-16 14 -8 36q12 30 38 22q26 8 38 -22q8 -22 -8 -36q-14 -10 -30 0z" fill="#ef4444" />
      {v !== 3 && <path d="M24 50q-4 8 -1 18" {...line} stroke="#fecaca" strokeWidth="7" />}
      {v === 1 && <circle cx="90" cy="56" r="17" fill="#ffffff" />}
    </>
  ),
  // 1: 屋根の色 / 2: ドアと窓が入れかわる / 3: えんとつがない
  house: (v) => (
    <>
      {v !== 3 && <path d="M68 12h14v28H68z" fill="#94a3b8" />}
      <path d="M16 46h68v46H16z" fill="#fde68a" />
      <path d="M50 8 96 50H4z" fill={v === 1 ? "#2563eb" : "#ef4444"} />
      <g transform={v === 2 ? "translate(100 0) scale(-1 1)" : undefined}>
        <path d="M26 60h20v32H26z" fill="#92400e" />
        <path d="M56 60h18v16H56z" fill="#38bdf8" />
      </g>
    </>
  ),
  // 1: 向きが反対 / 2: 窓がつながっている / 3: ライトがない
  car: (v) => (
    <g transform={v === 1 ? "translate(100 0) scale(-1 1)" : undefined}>
      <path d="M22 46 34 22h30l16 24h12q6 0 6 8v20H2V54q0 -8 8 -8z" fill="#14b8a6" />
      <path d="M32 44 39 29h22l11 15z" fill="#e0f2fe" />
      {v !== 2 && <path d="M50 27v18" {...line} stroke="#14b8a6" strokeWidth="6" />}
      {v !== 3 && <circle cx="90" cy="57" r="6" fill="#fde047" />}
      <circle cx="26" cy="75" r="12" fill={INK} />
      <circle cx="74" cy="75" r="12" fill={INK} />
    </g>
  ),
};

export function PictureTile({ name, variant }: { name: PictureName; variant: Variant }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="size-[82%]">
      {DRAW[name](variant)}
    </svg>
  );
}
