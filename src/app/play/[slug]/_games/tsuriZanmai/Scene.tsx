import { FISH, type FishKind } from "@/app/play/[slug]/_games/tsuriZanmai/constants";
import { FishArt } from "@/app/play/[slug]/_games/tsuriZanmai/FishArt";

// 絵の座標（viewBox 100 × 120）
export const WATER_Y = 36;
export const BOBBER_X = 68;
const ROD_BUTT = { x: 17, y: 23.5 };
const ROD_TIP = { x: 38, y: 7 };

// 雲（x の始まり・高さ・大きさ・流れる速さ）
const CLOUDS = [
  { x: 10, y: 9, s: 1, v: 0.5 },
  { x: 55, y: 5, s: 0.7, v: 0.35 },
  { x: 95, y: 13, s: 0.85, v: 0.6 },
];
// 背景を泳ぐ魚の影
const SHADOWS = [
  { y: 66, speed: 6, offset: 0, kind: FISH[2] },
  { y: 86, speed: -4.5, offset: 45, kind: FISH[4] },
  { y: 100, speed: 3.5, offset: 80, kind: FISH[6] },
];
// 光の筋（水面での x）
const RAYS = [18, 40, 62, 86];
// 海藻（根元の x と高さ）
const WEEDS = [
  { x: 6, h: 16 },
  { x: 10, h: 11 },
  { x: 47, h: 13 },
  { x: 84, h: 18 },
  { x: 89, h: 12 },
];
const BUBBLES = [
  { x: 30, speed: 9, offset: 0, r: 0.7 },
  { x: 33, speed: 7, offset: 30, r: 0.45 },
  { x: 76, speed: 8, offset: 55, r: 0.6 },
  { x: 92, speed: 10, offset: 12, r: 0.4 },
];

export type SceneProps = {
  clock: number;
  // 糸の先（うきか魚）を描くか
  lineVisible: boolean;
  // 巻いている魚（巻いていなければ null）
  hooked: { kind: FishKind; x: number; y: number; tilt: number } | null;
  tension: number;
  // うきを出すか・沈み（0〜4）・波紋が始まってからの時間（秒。null なら出さない）
  bobber: { visible: boolean; dip: number; rippleAge: number | null; splashAge: number | null };
  alert: boolean;
};

export function Scene({ clock, lineVisible, hooked, tension, bobber, alert }: SceneProps) {
  const bend = hooked ? Math.min(7, tension / 13) : 0;
  const tip = { x: ROD_TIP.x - bend * 0.35, y: ROD_TIP.y + bend };
  const rodControl = { x: 28, y: 11 + bend * 0.45 };
  const end = hooked ? { x: hooked.x + 3, y: hooked.y - 1 } : { x: BOBBER_X, y: WATER_Y + bobber.dip - 2.2 };
  // 糸のたるみ（張りが強いほどまっすぐ）
  const sag = hooked ? Math.max(0, 5 - tension / 16) : 4;
  const lineControl = { x: (tip.x + end.x) / 2, y: (tip.y + end.y) / 2 + sag };
  const wave = (i: number, amp: number, speed: number) => Math.sin(clock * speed + i) * amp;

  return (
    <svg viewBox="0 0 100 120" className="absolute inset-0 size-full" aria-hidden>
      <defs>
        <linearGradient id="tz-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a7fc0" />
          <stop offset="0.55" stopColor="#8cc7e8" />
          <stop offset="0.9" stopColor="#f6dcb6" />
          <stop offset="1" stopColor="#fbe9cf" />
        </linearGradient>
        <radialGradient id="tz-sun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fffbe8" />
          <stop offset="0.25" stopColor="#fff1b8" stopOpacity={0.9} />
          <stop offset="1" stopColor="#ffe6a0" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="tz-cloud" cx="0.5" cy="0.55" r="0.5">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.95} />
          <stop offset="0.7" stopColor="#ffffff" stopOpacity={0.6} />
          <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="tz-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3fb3cf" />
          <stop offset="0.12" stopColor="#1f93b8" />
          <stop offset="0.5" stopColor="#0f6a92" />
          <stop offset="1" stopColor="#06304f" />
        </linearGradient>
        <linearGradient id="tz-surface" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9fe3f0" stopOpacity={0.9} />
          <stop offset="1" stopColor="#9fe3f0" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="tz-ray" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e0fbff" stopOpacity={0.22} />
          <stop offset="1" stopColor="#e0fbff" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="tz-sand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a8f86" />
          <stop offset="1" stopColor="#3b4a4a" />
        </linearGradient>
        <linearGradient id="tz-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8b5a33" />
          <stop offset="1" stopColor="#4a2c17" />
        </linearGradient>
        <linearGradient id="tz-rod" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2b1a10" />
          <stop offset="1" stopColor="#5a3a22" />
        </linearGradient>
      </defs>

      {/* 空・太陽・雲・遠くの島 */}
      <rect width="100" height={WATER_Y} fill="url(#tz-sky)" />
      <circle cx="80" cy="14" r="16" fill="url(#tz-sun)" />
      <circle cx="80" cy="14" r="3.6" fill="#fffdf2" />
      {CLOUDS.map((cloud, i) => {
        const cx = ((((cloud.x + clock * cloud.v) % 140) + 140) % 140) - 20;
        return (
          <g key={i} transform={`translate(${cx} ${cloud.y}) scale(${cloud.s})`}>
            <ellipse cx="0" cy="0" rx="9" ry="3.2" fill="url(#tz-cloud)" />
            <ellipse cx="-4" cy="-1.6" rx="5" ry="3" fill="url(#tz-cloud)" />
            <ellipse cx="3" cy="-2.2" rx="5.5" ry="3.4" fill="url(#tz-cloud)" />
          </g>
        );
      })}
      <path
        d={`M52 ${WATER_Y} C56 ${WATER_Y - 4} 60 ${WATER_Y - 6.5} 66 ${WATER_Y - 5.5} C71 ${WATER_Y - 4.8} 74 ${WATER_Y - 2} 79 ${WATER_Y} Z`}
        fill="#6f93ad"
        opacity={0.75}
      />
      <path
        d={`M74 ${WATER_Y} C80 ${WATER_Y - 3} 88 ${WATER_Y - 3.6} 100 ${WATER_Y - 2.2} V${WATER_Y} Z`}
        fill="#86a6bd"
        opacity={0.6}
      />

      {/* 海 */}
      <rect y={WATER_Y} width="100" height={120 - WATER_Y} fill="url(#tz-sea)" />
      {/* 光の筋 */}
      {RAYS.map((rx, i) => {
        const sway = wave(i * 1.7, 3, 0.35);
        return (
          <path
            key={rx}
            d={`M${rx - 2 + sway} ${WATER_Y} L${rx + 3 + sway} ${WATER_Y} L${rx + 12 + sway * 2} 112 L${rx - 2 + sway * 2} 112 Z`}
            fill="url(#tz-ray)"
          />
        );
      })}
      {/* 海の底 */}
      <path
        d="M0 108 C15 104 28 107 42 105 C58 103 70 108 84 105 C92 103.5 97 104.5 100 104 V120 H0 Z"
        fill="url(#tz-sand)"
      />
      <ellipse cx="22" cy="109" rx="6" ry="3" fill="#2f3b3d" />
      <ellipse cx="25" cy="108" rx="3" ry="2" fill="#435355" />
      <ellipse cx="68" cy="110" rx="4.5" ry="2.2" fill="#334244" />
      {WEEDS.map((weed, i) => {
        const tipX = weed.x + wave(i * 2.1, 2.4, 1.1);
        return (
          <path
            key={i}
            d={`M${weed.x} 110 Q${weed.x + wave(i, 1.6, 0.9)} ${110 - weed.h / 2} ${tipX} ${110 - weed.h}`}
            stroke={i % 2 ? "#2f7d5c" : "#3c8f62"}
            strokeWidth={1.5}
            strokeLinecap="round"
            fill="none"
            opacity={0.85}
          />
        );
      })}
      {/* 泳ぐ影 */}
      {SHADOWS.map((shadow, i) => {
        const sx = ((((shadow.offset + clock * shadow.speed) % 150) + 150) % 150) - 25;
        return (
          <g key={i} opacity={0.32}>
            <FishArt
              kind={shadow.kind}
              x={sx}
              y={shadow.y + wave(i, 1.2, 0.8)}
              flip={shadow.speed < 0}
              silhouette="#04263c"
            />
          </g>
        );
      })}
      {/* 泡 */}
      {BUBBLES.map((bubble, i) => {
        const by = 108 - ((bubble.offset + clock * bubble.speed) % 70);
        return (
          <circle
            key={i}
            cx={bubble.x + wave(i * 3, 0.8, 2)}
            cy={by}
            r={bubble.r}
            fill="none"
            stroke="#d9f6ff"
            strokeWidth={0.2}
            opacity={0.6}
          />
        );
      })}
      {/* 水面の明るさと波 */}
      <rect y={WATER_Y} width="100" height="9" fill="url(#tz-surface)" />
      {[0, 1, 2].map((layer) => (
        <path
          key={layer}
          d={`M-5 ${WATER_Y + layer * 2.2} ${Array.from({ length: 12 }, (_, i) => {
            const x = i * 10 - 5 + ((clock * (2 + layer)) % 10);
            return `Q${x + 2.5} ${WATER_Y + layer * 2.2 - 0.8 + wave(i + layer, 0.3, 1.5)} ${x + 5} ${WATER_Y + layer * 2.2} T${x + 10} ${WATER_Y + layer * 2.2}`;
          }).join(" ")}`}
          stroke="#e8fbff"
          strokeOpacity={0.55 - layer * 0.15}
          strokeWidth={0.35}
          fill="none"
        />
      ))}
      {/* 太陽の照り返し */}
      {Array.from({ length: 9 }, (_, i) => {
        const gy = WATER_Y + 0.8 + i * 0.9;
        const width = 1.5 + (i % 3) * 1.2;
        return (
          <rect
            key={i}
            x={80 - width / 2 + wave(i * 2.3, 2 + i * 0.3, 0.9)}
            y={gy}
            width={width}
            height={0.3}
            rx={0.15}
            fill="#fffbe6"
            opacity={0.35 + 0.35 * Math.max(0, Math.sin(clock * 5 + i * 1.3))}
          />
        );
      })}

      {/* 桟橋 */}
      <rect x="-1" y={WATER_Y - 7} width="29" height="2.6" fill="url(#tz-wood)" />
      {[0, 6, 12, 18, 24].map((px) => (
        <path key={px} d={`M${px + 4.6} ${WATER_Y - 7} v2.6`} stroke="#3a2212" strokeWidth={0.2} />
      ))}
      {[3, 15, 25].map((px) => (
        <g key={px}>
          <rect x={px} y={WATER_Y - 4.4} width="2" height="7" fill="#4a2c17" />
          <rect x={px} y={WATER_Y + 1} width="2" height="7" fill="#2a1a0f" opacity={0.6} />
        </g>
      ))}

      {/* 釣り人（逆光のシルエット） */}
      <g>
        <path
          d={`M10 ${WATER_Y - 7} C10 ${WATER_Y - 13} 11.4 ${WATER_Y - 18} 14 ${WATER_Y - 18.4} C16.8 ${WATER_Y - 18.2} 18.4 ${WATER_Y - 14} 18.6 ${WATER_Y - 7} Z`}
          fill="#1c2633"
        />
        {/* 足（桟橋からぶら下げる） */}
        <path
          d={`M16 ${WATER_Y - 7} q4 0.2 5 3.4 M18 ${WATER_Y - 7} q3.6 0.4 4.4 3.6`}
          stroke="#1c2633"
          strokeWidth={1.6}
          strokeLinecap="round"
          fill="none"
        />
        {/* 腕 */}
        <path
          d={`M15.4 ${WATER_Y - 15.6} Q17 ${WATER_Y - 13.2} ${ROD_BUTT.x + 0.6} ${ROD_BUTT.y + 0.3}`}
          stroke="#1c2633"
          strokeWidth={1.4}
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="14.2" cy={WATER_Y - 20.6} r="2.4" fill="#2a3442" />
        {/* 麦わら帽子 */}
        <ellipse cx="14.2" cy={WATER_Y - 21.8} rx="4.6" ry="1" fill="#c9a24f" />
        <path
          d={`M11.8 ${WATER_Y - 21.9} Q12 ${WATER_Y - 24.4} 14.2 ${WATER_Y - 24.5} Q16.4 ${WATER_Y - 24.4} 16.6 ${WATER_Y - 21.9} Z`}
          fill="#d9b563"
        />
        <path d={`M11.9 ${WATER_Y - 22.3} H16.5`} stroke="#9b3b2a" strokeWidth={0.5} />
      </g>

      {/* さお（張りでしなる） */}
      <path
        d={`M${ROD_BUTT.x} ${ROD_BUTT.y} Q${rodControl.x} ${rodControl.y} ${tip.x} ${tip.y}`}
        stroke="url(#tz-rod)"
        strokeWidth={0.9}
        strokeLinecap="round"
        fill="none"
      />
      <path
        d={`M${ROD_BUTT.x} ${ROD_BUTT.y} Q${rodControl.x} ${rodControl.y} ${tip.x} ${tip.y}`}
        stroke="#c08b5c"
        strokeOpacity={0.5}
        strokeWidth={0.25}
        fill="none"
      />
      <circle cx={ROD_BUTT.x + 1.2} cy={ROD_BUTT.y - 1.4} r={0.9} fill="#9ca3af" />

      {/* 糸 */}
      {lineVisible && (
        <path
          d={`M${tip.x} ${tip.y} Q${lineControl.x} ${lineControl.y} ${end.x} ${end.y}`}
          stroke={alert ? "#ff5a7a" : "#f8fafc"}
          strokeOpacity={0.9}
          strokeWidth={hooked ? 0.28 + tension / 300 : 0.22}
          fill="none"
        />
      )}

      {/* うき・波紋・しぶき */}
      {bobber.visible && (
        <g>
          {bobber.rippleAge !== null &&
            [0, 0.35].map((delay) => {
              const age = bobber.rippleAge! - delay;
              if (age < 0 || age > 1.1) return null;
              return (
                <ellipse
                  key={delay}
                  cx={BOBBER_X}
                  cy={WATER_Y + 0.3}
                  rx={1.5 + age * 9}
                  ry={0.4 + age * 1.6}
                  fill="none"
                  stroke="#f0fdff"
                  strokeWidth={0.3}
                  opacity={Math.max(0, 0.9 - age * 0.85)}
                />
              );
            })}
          {bobber.splashAge !== null &&
            bobber.splashAge < 0.45 &&
            [-3, -1.5, 0, 1.5, 3].map((dx, i) => (
              <circle
                key={dx}
                cx={BOBBER_X + dx * (1 + bobber.splashAge! * 3)}
                cy={WATER_Y - 1 - (2 + (i % 2)) * Math.sin((bobber.splashAge! / 0.45) * Math.PI) * 1.6}
                r={0.45}
                fill="#e8fbff"
              />
            ))}
          <g transform={`translate(${BOBBER_X} ${WATER_Y + bobber.dip})`}>
            <line x1="0" y1="-4.6" x2="0" y2="-2.4" stroke="#f8fafc" strokeWidth={0.3} />
            <ellipse cx="0" cy="-1.2" rx="1.6" ry="1.4" fill="#e11d48" />
            <ellipse cx="0" cy="0.4" rx="1.6" ry="1" fill="#f8fafc" />
            <ellipse cx="-0.5" cy="-1.6" rx="0.4" ry="0.6" fill="#fff" opacity={0.6} />
            {/* 水面から下は少し見えにくく */}
            <rect x="-2" y="0.5" width="4" height="2" fill="#1f93b8" opacity={0.55} />
          </g>
          <line
            x1={BOBBER_X}
            y1={WATER_Y + bobber.dip + 1}
            x2={BOBBER_X}
            y2={WATER_Y + 22}
            stroke="#e0f2fe"
            strokeWidth={0.18}
            opacity={0.45}
          />
        </g>
      )}

      {/* かかっている魚 */}
      {hooked && <FishArt kind={hooked.kind} x={hooked.x} y={hooked.y} tilt={hooked.tilt} flip />}
    </svg>
  );
}
