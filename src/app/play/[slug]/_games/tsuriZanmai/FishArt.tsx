import type { FishKind } from "@/app/play/[slug]/_games/tsuriZanmai/constants";

// 魚（と長ぐつ）の絵。原点が絵のまんなか、右向き。大きさは scale（1 で幅およそ 20）
export function FishArt({
  kind,
  x,
  y,
  scale = 1,
  flip = false,
}: {
  kind: FishKind;
  x: number;
  y: number;
  scale?: number;
  flip?: boolean;
}) {
  const s = kind.scale * scale;
  const transform = `translate(${x} ${y}) scale(${flip ? -s : s} ${s})`;
  if (kind.id === "boot") {
    return (
      <g transform={transform}>
        <path d="M-5 -9 h7 v11 h6 q3 0 3 3 v3 h-16 z" fill={kind.color} stroke="#1e293b" strokeWidth={0.6} />
        <rect x={-5.5} y={-10} width={8} height={2.2} rx={0.8} fill={kind.belly} />
      </g>
    );
  }
  return (
    <g transform={transform}>
      <path d="M-9 0 L-14 -5 L-13 0 L-14 5 Z" fill={kind.color} />
      <ellipse cx={0} cy={0} rx={10} ry={4.6} fill={kind.color} />
      <ellipse cx={0.5} cy={1.6} rx={8} ry={2.4} fill={kind.belly} />
      <path d="M-3 -4.2 Q0 -7.5 4 -4.4 Z" fill={kind.color} />
      <circle cx={6.2} cy={-1} r={1.2} fill="white" />
      <circle cx={6.5} cy={-1} r={0.6} fill="#0f172a" />
    </g>
  );
}
