// パネルに切り分ける絵（朝焼けの山と湖）。1回だけ <defs> に描き、パネルごとに viewBox で切り出して <use> で並べる
// 絵の座標は 0〜100 の正方形。どのパネルにも見分けの付く物（太陽・雪山・木・鳥・湖の照り返し）が入るように置いている

// 細い松の木（x: 根元、h: 高さ）
function Pine({ x, y, h, color }: { x: number; y: number; h: number; color: string }) {
  const w = h * 0.36;
  return (
    <g fill={color}>
      <rect x={x - 0.5} y={y - h * 0.15} width="1" height={h * 0.18} />
      <path
        d={`M${x} ${y - h} L${x + w * 0.5} ${y - h * 0.6} L${x + w * 0.28} ${y - h * 0.6} L${x + w * 0.75} ${y - h * 0.3} L${x + w * 0.4} ${y - h * 0.3} L${x + w} ${y - h * 0.12} L${x - w} ${y - h * 0.12} L${x - w * 0.4} ${y - h * 0.3} L${x - w * 0.75} ${y - h * 0.3} L${x - w * 0.28} ${y - h * 0.6} L${x - w * 0.5} ${y - h * 0.6} Z`}
      />
    </g>
  );
}

const MOUNTAIN_FAR =
  "M0 52 L10 44 L18 47 L28 36 L36 42 L44 38 L54 46 L62 40 L74 47 L84 41 L92 45 L100 40 L100 62 L0 62 Z";
const MOUNTAIN_MID =
  "M0 56 L8 50 L16 54 L26 30 L31 34 L35 31 L46 50 L54 47 L60 52 L70 44 L78 50 L88 46 L100 54 L100 62 L0 62 Z";
const SNOW = "M26 30 L22.6 37 L25 36 L26.6 38.5 L28.6 35.5 L31 34 Z M35 31 L33 34 L35.5 35 L37.5 33.6 Z";

export function PuzzleArtDefs({ id }: { id: string }) {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#25357a" />
          <stop offset="0.3" stopColor="#5d63ad" />
          <stop offset="0.62" stopColor="#d9819a" />
          <stop offset="0.8" stopColor="#f6b27a" />
          <stop offset="1" stopColor="#ffd9a0" />
        </linearGradient>
        <radialGradient id={`${id}-sun`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fffbe8" />
          <stop offset="0.25" stopColor="#ffe6a8" />
          <stop offset="0.5" stopColor="#ffc178" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ff9a6a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-far`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a7fb4" />
          <stop offset="1" stopColor="#c8a2b8" />
        </linearGradient>
        <linearGradient id={`${id}-mid`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4a4f86" />
          <stop offset="0.55" stopColor="#3a3d6e" />
          <stop offset="1" stopColor="#2c2f58" />
        </linearGradient>
        <linearGradient id={`${id}-lake`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f2b38a" />
          <stop offset="0.25" stopColor="#b27a9c" />
          <stop offset="0.7" stopColor="#4a5690" />
          <stop offset="1" stopColor="#25305e" />
        </linearGradient>
        <linearGradient id={`${id}-shore`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c4a3a" />
          <stop offset="1" stopColor="#13241c" />
        </linearGradient>
        <linearGradient id={`${id}-cloud`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe7d2" />
          <stop offset="1" stopColor="#e892a6" />
        </linearGradient>
        <g id={id}>
          <rect width="100" height="62" fill={`url(#${id}-sky)`} />
          {/* 星（まだ暗い空の上のほう） */}
          {[
            [8, 6],
            [21, 12],
            [37, 4],
            [52, 9],
            [83, 5],
            [92, 14],
            [12, 18],
            [64, 3],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="0.45" fill="#fff" opacity="0.8" />
          ))}
          {/* 太陽と光 */}
          <circle cx="66" cy="38" r="26" fill={`url(#${id}-sun)`} />
          <circle cx="66" cy="38" r="5.4" fill="#fff6dc" />
          {/* 沈んでいく月 */}
          <path d="M16 6.5 a5 5 0 1 0 4.6 7.2 a4 4 0 1 1 -4.6 -7.2 Z" fill="#fdf3d6" opacity="0.95" />
          {/* 朝日に染まる雲 */}
          <g fill={`url(#${id}-cloud)`} opacity="0.95">
            <ellipse cx="22" cy="24" rx="12" ry="2.6" />
            <ellipse cx="28" cy="22.4" rx="7" ry="2.4" />
            <ellipse cx="78" cy="28" rx="13" ry="2.2" />
            <ellipse cx="84" cy="26.6" rx="6" ry="2" />
            <ellipse cx="50" cy="15" rx="9" ry="1.6" opacity="0.75" />
            <ellipse cx="40" cy="8" rx="7" ry="1.2" opacity="0.55" />
            <ellipse cx="88" cy="12" rx="9" ry="1.5" opacity="0.6" />
          </g>
          {/* 鳥 */}
          <g fill="none" stroke="#2b2346" strokeWidth="0.55" strokeLinecap="round">
            <path d="M44 27 q1.4 -1.2 2.8 0 q1.4 -1.2 2.8 0" />
            <path d="M51 31 q1 -0.9 2 0 q1 -0.9 2 0" />
            <path d="M40 32.5 q0.8 -0.7 1.6 0 q0.8 -0.7 1.6 0" />
          </g>
          {/* 山 */}
          <path d={MOUNTAIN_FAR} fill={`url(#${id}-far)`} />
          <path d={MOUNTAIN_MID} fill={`url(#${id}-mid)`} />
          <path d={SNOW} fill="#f4e6f0" />
          {/* 湖と、山の映り込み */}
          <rect y="62" width="100" height="38" fill={`url(#${id}-lake)`} />
          <g transform="translate(0 124) scale(1 -1)" opacity="0.35">
            <path d={MOUNTAIN_FAR} fill="#8a7fb4" />
            <path d={MOUNTAIN_MID} fill="#2c2f58" />
          </g>
          {/* 太陽の照り返し */}
          <g fill="#ffe9be">
            {[
              [64, 64, 8],
              [65.5, 67, 6],
              [63, 70, 9],
              [66, 73.5, 5],
              [62.5, 77, 7],
              [65, 81, 4],
            ].map(([x, y, w]) => (
              <rect key={y} x={x} y={y} width={w} height="0.7" rx="0.35" opacity={0.9 - (y - 64) / 25} />
            ))}
          </g>
          <g stroke="#f6d3b6" strokeWidth="0.35" opacity="0.45">
            <line x1="8" y1="70" x2="26" y2="70" />
            <line x1="30" y1="76" x2="44" y2="76" />
            <line x1="78" y1="72" x2="94" y2="72" />
            <line x1="12" y1="84" x2="24" y2="84" />
          </g>
          {/* 手前の岸と木 */}
          <path d="M0 86 Q14 80 30 85 Q38 88 40 100 L0 100 Z" fill={`url(#${id}-shore)`} />
          <path d="M100 80 Q86 79 76 86 Q70 92 72 100 L100 100 Z" fill={`url(#${id}-shore)`} />
          <Pine x={7} y={88} h={30} color="#142b22" />
          <Pine x={16} y={87} h={22} color="#1b3529" />
          <Pine x={92} y={84} h={34} color="#142b22" />
          <Pine x={83} y={86} h={24} color="#1b3529" />
          {/* 小舟 */}
          <path d="M44 88 L56 88 L54 90 L46 90 Z" fill="#2a1a20" />
          <path d="M50 88 L50 82.5 L53.5 87.4 Z" fill="#f7e0c6" />
          <ellipse cx="50" cy="91" rx="8" ry="0.6" fill="#f6d3b6" opacity="0.3" />
        </g>
      </defs>
    </svg>
  );
}

// 絵の一部（そろったときの位置 home のマス）を描く
export function PuzzleArtPiece({ id, n, home }: { id: string; n: number; home: number }) {
  const w = 100 / n;
  return (
    <svg
      viewBox={`${(home % n) * w} ${Math.floor(home / n) * w} ${w} ${w}`}
      preserveAspectRatio="none"
      className="absolute inset-0 size-full"
      aria-hidden
    >
      <use href={`#${id}`} />
    </svg>
  );
}
