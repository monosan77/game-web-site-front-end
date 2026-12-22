import { useId } from "react";
import type { FishKind } from "@/app/play/[slug]/_games/tsuriZanmai/constants";

// からだの形（右向き。鼻先が x=12、尾の付け根が x=-10）
const BODY =
  "M12 0.4 C10.5 -3.6 5 -6.2 -1 -5.6 C-5.5 -5.1 -8.6 -2.9 -10.2 0 C-8.6 2.9 -5.5 5.1 -1 5.6 C5 6.2 10.5 3.8 12 0.4 Z";
// 細長い魚（かつお・まぐろ・さば）
const BODY_SLIM =
  "M12.5 0.3 C10.5 -3.2 4.5 -5 -1.5 -4.7 C-6 -4.3 -9 -2.4 -10.4 0 C-9 2.4 -6 4.3 -1.5 4.7 C4.5 5 10.5 3.4 12.5 0.3 Z";
// 体高のある魚（たい）
const BODY_DEEP =
  "M12 1 C11 -3.5 6 -7.6 -0.5 -7.2 C-5.5 -6.8 -8.6 -3.6 -10 0 C-8.6 3.4 -5.5 6.3 -0.5 6.6 C6 7 11 4.6 12 1 Z";

// 魚（と長ぐつ）の絵。原点が絵のまんなか、右向き。大きさは scale（1 で幅およそ 28）
export function FishArt({
  kind,
  x,
  y,
  scale = 1,
  flip = false,
  tilt = 0,
  silhouette,
}: {
  kind: FishKind;
  x: number;
  y: number;
  scale?: number;
  flip?: boolean;
  // かたむき（度）
  tilt?: number;
  // 影として1色で描くとき、その色
  silhouette?: string;
}) {
  const id = useId().replace(/:/g, "");
  const s = kind.scale * scale;
  const transform = `translate(${x} ${y}) rotate(${tilt}) scale(${flip ? -s : s} ${s})`;

  if (kind.id === "boot") {
    return (
      <g transform={transform}>
        <defs>
          <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={kind.color} />
            <stop offset="0.55" stopColor={kind.side} />
            <stop offset="1" stopColor={kind.color} />
          </linearGradient>
        </defs>
        <path
          d="M-6 -10 h8 v10.5 c0 1 1 1.6 2 1.8 l5 1 c2 0.4 3.2 1.6 3.2 3.4 v1.6 h-18.2 z"
          fill={silhouette ?? `url(#${id}b)`}
        />
        {!silhouette && (
          <>
            <rect x={-6.6} y={-11} width={9.2} height={2.4} rx={0.9} fill={kind.belly} />
            <path d="M-6 6 h18.2 v1.3 h-18.2 z" fill="#2b1a10" />
            <path d="M-4.6 -8 v14" stroke="#fff" strokeOpacity={0.18} strokeWidth={0.9} />
          </>
        )}
      </g>
    );
  }

  const body = kind.id === "tai" ? BODY_DEEP : ["katsuo", "maguro", "saba"].includes(kind.id) ? BODY_SLIM : BODY;
  const top = kind.id === "tai" ? -7.2 : -5.4;
  if (silhouette) {
    return (
      <g transform={transform} fill={silhouette}>
        <path d="M-9.6 0 L-15.6 -5.6 Q-13.6 0 -15.6 5.6 Z" />
        <path d={body} />
        <path d={`M-3 ${top + 0.6} Q0 ${top - 3.4} 4 ${top + 0.8} Z`} />
      </g>
    );
  }

  return (
    <g transform={transform}>
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={kind.color} />
          <stop offset="0.42" stopColor={kind.side} />
          <stop offset="0.62" stopColor={kind.belly} />
          <stop offset="1" stopColor={kind.belly} />
        </linearGradient>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={kind.color} stopOpacity={0.95} />
          <stop offset="1" stopColor={kind.side} stopOpacity={0.85} />
        </linearGradient>
        <radialGradient id={`${id}h`} cx="0.55" cy="0.3" r="0.6">
          <stop offset="0" stopColor="#fff" stopOpacity={0.45} />
          <stop offset="1" stopColor="#fff" stopOpacity={0} />
        </radialGradient>
        <clipPath id={`${id}c`}>
          <path d={body} />
        </clipPath>
      </defs>
      {/* 尾びれ */}
      <path
        d="M-9.6 0 C-11.5 -1.5 -13.5 -4 -15.8 -6 C-14.6 -2.4 -14.2 -0.8 -14.8 0 C-14.2 0.8 -14.6 2.4 -15.8 6 C-13.5 4 -11.5 1.5 -9.6 0 Z"
        fill={`url(#${id}f)`}
      />
      {/* 背びれ・しりびれ */}
      {kind.id === "maguro" || kind.id === "katsuo" ? (
        <>
          <path d={`M-1 ${top + 0.8} L1.5 ${top - 3.6} L4 ${top + 0.9} Z`} fill={kind.color} />
          <path d={`M-4.5 ${top + 1.6} L-3 ${top - 1.2} L-1.6 ${top + 1.2} Z`} fill={kind.color} />
          <path d="M-3.5 4.2 L-2.6 6.4 L-1.2 4.4 Z" fill={kind.side} />
          {/* 小離鰭（黄色い小さなひれ） */}
          {[-5.6, -7, -8.4].map((fx) => (
            <g key={fx} fill={kind.id === "maguro" ? "#facc15" : kind.side}>
              <path d={`M${fx} -2.9 l0.7 -1 l0.6 1.1 z`} />
              <path d={`M${fx} 2.9 l0.7 1 l0.6 -1.1 z`} />
            </g>
          ))}
        </>
      ) : (
        <>
          <path d={`M-5 ${top + 1.3} C-3.6 ${top - 2.6} 1.2 ${top - 3.2} 4.6 ${top + 0.9} Z`} fill={`url(#${id}f)`} />
          {[-3.6, -1.6, 0.4, 2.4].map((sx) => (
            <path key={sx} d={`M${sx} ${top + 0.8} L${sx + 0.4} ${top - 2.1}`} stroke={kind.color} strokeWidth={0.25} />
          ))}
          <path d="M-5.4 4.4 C-4.4 6.6 -2 6.6 -0.6 5 Z" fill={kind.side} opacity={0.9} />
        </>
      )}
      {/* からだ */}
      <path d={body} fill={`url(#${id}g)`} />
      <g clipPath={`url(#${id}c)`}>
        {/* 模様 */}
        {kind.id === "saba" &&
          [-8, -5, -2, 1, 4].map((wx) => (
            <path
              key={wx}
              d={`M${wx} -6 q1.4 1.6 0 3 q-1.4 1.4 0.2 2.6`}
              stroke="#0b3446"
              strokeWidth={0.55}
              fill="none"
              opacity={0.8}
            />
          ))}
        {kind.id === "tai" &&
          [
            [-4, -3.6],
            [-1, -4.6],
            [2, -3.8],
            [-2.6, -1.6],
            [0.8, -2],
            [4, -2.4],
            [-6, -1.6],
          ].map(([dx, dy]) => <circle key={`${dx}${dy}`} cx={dx} cy={dy} r={0.42} fill="#7dd3fc" opacity={0.9} />)}
        {kind.id === "katsuo" &&
          [1.4, 2.6, 3.8].map((ly) => (
            <path
              key={ly}
              d={`M9 ${ly} Q0 ${ly + 0.6} -10 ${ly - 0.4}`}
              stroke="#334155"
              strokeWidth={0.5}
              opacity={0.6}
              fill="none"
            />
          ))}
        {kind.id === "aji" && (
          <path d="M-10 0.4 Q-2 -0.2 4 -0.6" stroke="#e5d48a" strokeWidth={0.9} fill="none" opacity={0.9} />
        )}
        {kind.id === "suzuki" && (
          <path d="M-10 -1 Q0 -2.6 8 -1.6" stroke="#1f2a33" strokeWidth={0.3} fill="none" opacity={0.5} />
        )}
        {/* 側線 */}
        <path d="M8 -1 Q0 -2.2 -10 -0.2" stroke={kind.color} strokeWidth={0.22} fill="none" opacity={0.6} />
        {/* つや */}
        <ellipse cx={1} cy={-3} rx={9} ry={2.6} fill={`url(#${id}h)`} />
      </g>
      {/* えら・むなびれ */}
      <path d={`M7 -3.6 Q5.2 0 7 3.8`} stroke={kind.color} strokeWidth={0.4} fill="none" opacity={0.7} />
      <path
        d="M5.4 0.8 C3.6 1.6 1.8 3.4 1.2 4 C3 3.6 4.8 2.6 5.8 1.6 Z"
        fill={kind.side}
        stroke={kind.color}
        strokeWidth={0.15}
        opacity={0.95}
      />
      {/* 目 */}
      <circle cx={9} cy={-1.3} r={1.35} fill="#f8fafc" />
      <circle cx={9.2} cy={-1.3} r={0.85} fill="#0f172a" />
      <circle cx={9.5} cy={-1.7} r={0.3} fill="#fff" />
      {/* 口 */}
      <path d="M12 0.6 q-0.9 0.4 -1.7 0.2" stroke={kind.color} strokeWidth={0.3} fill="none" />
    </g>
  );
}
