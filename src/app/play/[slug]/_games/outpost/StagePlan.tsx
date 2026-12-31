import { COLS, ROWS } from "@/app/play/[slug]/_games/outpost/constants";
import type { Stage } from "@/app/play/[slug]/_games/outpost/stages";

const UNIT = 20;
const at = (cell: number) => (cell + 0.5) * UNIT;

// 等高線。戦場ごとに少しずつ形が違う
function contour(seed: number, level: number) {
  const points = Array.from({ length: 23 }, (_, i) => {
    const x = (i * ROWS * UNIT) / 22;
    const y = (level - 0.5) * 34 + Math.sin(i * 0.42 + seed) * 13 + Math.sin(i * 0.17 + seed * 2 + level * 0.5) * 18;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return points.join(" ");
}

// ステージの作戦図。盤を横に寝かせて、道・障害物・基地を線で描く
export function StagePlan({ stage, seed }: { stage: Stage; seed: number }) {
  const points = stage.paths[0];
  const [baseX, baseY] = points[points.length - 1];
  return (
    <svg
      viewBox={`0 0 ${ROWS * UNIT + 10} ${COLS * UNIT}`}
      className="block w-full bg-[#17150f] ring-1 ring-[#55514a]"
      aria-hidden
    >
      <g fill="none" stroke="#6b4a30" strokeWidth="0.8" opacity="0.75">
        {[0, 1, 2, 3, 4, 5, 6].map((level) => (
          <polyline key={level} points={contour(seed * 1.7, level)} />
        ))}
      </g>
      <g stroke="#3b362c" strokeWidth="0.5">
        {Array.from({ length: ROWS - 1 }, (_, i) => (
          <line key={`x${i}`} x1={(i + 1) * UNIT} x2={(i + 1) * UNIT} y1="0" y2={COLS * UNIT} />
        ))}
        {Array.from({ length: COLS - 1 }, (_, i) => (
          <line key={`y${i}`} y1={(i + 1) * UNIT} y2={(i + 1) * UNIT} x1="0" x2={ROWS * UNIT} />
        ))}
      </g>
      {stage.decor.flatMap((row, y) =>
        [...row].map((mark, x) => {
          const [cx, cy] = [at(y), at(x)];
          if (mark === "R")
            return <path key={`${x},${y}`} d={`M${cx - 6} ${cy + 5}l6 -11l6 11z`} fill="#4d3a2a" stroke="#8a6a4c" />;
          if (mark === "C")
            return <rect key={`${x},${y}`} x={cx - 5} y={cy - 5} width="10" height="10" fill="none" stroke="#8a6a4c" />;
          if (mark === "H")
            return (
              <circle key={`${x},${y}`} cx={cx} cy={cy} r="6" fill="#0c0a07" stroke="#8a6a4c" strokeDasharray="2 2" />
            );
          return null;
        }),
      )}
      {stage.paths.map((path, i) => {
        const line = path.map(([x, y]) => `${at(y)},${at(x)}`).join(" ");
        const [x, y] = path[0];
        return (
          <g key={i} fill="none" strokeLinejoin="miter">
            <polyline points={line} stroke="#5a3a22" strokeWidth="13" />
            <polyline points={line} stroke="#ff9a5c" strokeWidth="2" strokeDasharray="7 5" />
            <path d={`M${at(y) + 15} ${at(x) - 6}l8 6l-8 6z`} fill="#ff5a34" />
          </g>
        );
      })}
      <g transform={`translate(${at(baseY)} ${at(baseX)})`}>
        <circle r="12" fill="#17150f" stroke="#ded7c8" strokeWidth="1.5" />
        <path d="M-6 5v-5l6 -5l6 5v5z" fill="#ded7c8" />
      </g>
    </svg>
  );
}
