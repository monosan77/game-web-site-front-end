import type { Ref } from "react";
import { LABEL_MAX_CHARS } from "@/app/play/[slug]/_tools/roulette/constants";
import { segmentColors, truncateLabel } from "@/app/play/[slug]/_tools/roulette/logic";
import type { RouletteItem } from "@/app/play/[slug]/_tools/roulette/useRoulette";

const RADIUS = 96;
const LABEL_RADIUS = 58;

// 盤面の上から時計回りに angle 度の位置（中心が原点）
function point(angle: number, radius: number): [number, number] {
  const rad = (angle * Math.PI) / 180;
  return [Math.sin(rad) * radius, -Math.cos(rad) * radius];
}

function segmentPath(from: number, to: number): string {
  const [x0, y0] = point(from, RADIUS);
  const [x1, y1] = point(to, RADIUS);
  const largeArc = to - from > 180 ? 1 : 0;
  return `M 0 0 L ${x0} ${y0} A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${x1} ${y1} Z`;
}

type RouletteWheelProps = {
  items: RouletteItem[];
  // 回転を書き換える要素（useRoulette が transform を直接書き換える）
  wheelRef: Ref<SVGGElement>;
  // 当たった項目（items の index）。ほかの項目を暗くし、当たりを外側に少し出して縁取りを点滅させる
  highlight: number | null;
};

// 当たりの扇形を外側に出す距離
const HIGHLIGHT_OFFSET = 5;

// 回転中は React で描き直さず、useRoulette が transform を書き換えるだけで回す
export function RouletteWheel({ items, wheelRef, highlight }: RouletteWheelProps) {
  const count = items.length;
  const segment = 360 / count;
  const colors = segmentColors(count);
  const fontSize = Math.max(6, Math.min(13, 15 - count * 0.3));

  return (
    <svg viewBox="-100 -100 200 200" className="size-full overflow-visible drop-shadow-md">
      <circle r="99" className="fill-slate-700" />
      <g ref={wheelRef}>
        {items.map((item, i) => {
          const mid = (i + 0.5) * segment;
          const [lx, ly] = point(mid, LABEL_RADIUS);
          const path = segmentPath(i * segment, (i + 1) * segment);
          const isWinner = highlight === item.index;
          const dimmed = highlight !== null && !isWinner;
          const [ox, oy] = isWinner ? point(mid, HIGHLIGHT_OFFSET) : [0, 0];
          return (
            <g
              key={item.index}
              style={{
                opacity: dimmed ? 0.3 : 1,
                transform: `translate(${ox}px, ${oy}px)`,
                transition: "opacity 300ms ease-out, transform 300ms ease-out",
              }}
            >
              <path d={path} fill={colors[i]} stroke="#ffffff" strokeWidth="1" />
              {isWinner && (
                <path
                  d={path}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="4"
                  strokeLinejoin="round"
                  className="animate-pulse motion-reduce:animate-none"
                />
              )}
              <text
                x={lx}
                y={ly}
                transform={`rotate(${mid - 90} ${lx} ${ly})`}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={fontSize}
                fontWeight={800}
                className="fill-slate-900"
              >
                {truncateLabel(item.label, LABEL_MAX_CHARS)}
              </text>
            </g>
          );
        })}
      </g>
      <circle r="16" className="fill-white stroke-slate-300" strokeWidth="2" />
    </svg>
  );
}
