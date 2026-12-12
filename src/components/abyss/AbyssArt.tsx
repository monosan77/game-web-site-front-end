// 深淵の墓標の絵。コードで描いたドット絵の仮の絵で、本番ではゲームのドット絵か画面の画像・動画に差し替える
// （doc-repo/06-games/abyss/README.md の「ホームからの入口」）。どれも飾りなので読み上げない。
// グラデーションの id は絵ごとに決まっている。同じ絵を1ページに2回出しても、中身が同じなので見た目は変わらない

// A: ダンジョンの一場面（たいまつ・帰還の輪・墓標・ランタンを持った主人公）。入口のページとホームのヒーローで使う
export function AbyssScene() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 160 100"
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
      className="absolute inset-0 size-full"
    >
      <defs>
        <pattern id="abyss-scene-tile" width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill="#161a26" />
          <rect width="8" height="1" fill="#0d0f17" />
          <rect width="1" height="8" fill="#0d0f17" />
        </pattern>
        <pattern id="abyss-scene-brick" width="12" height="6" patternUnits="userSpaceOnUse">
          <rect width="12" height="6" fill="#222739" />
          <rect width="12" height="1" fill="#141826" />
          <rect x="6" width="1" height="3" fill="#141826" />
          <rect y="3" width="12" height="1" fill="#141826" />
        </pattern>
        <radialGradient id="abyss-scene-warm">
          <stop offset="0" stopColor="#ffb35c" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffb35c" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="abyss-scene-cold">
          <stop offset="0" stopColor="#8ec5ff" stopOpacity=".5" />
          <stop offset="1" stopColor="#8ec5ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="abyss-scene-dark" cx=".5" cy=".55" r=".65">
          <stop offset=".3" stopColor="#05060a" stopOpacity="0" />
          <stop offset="1" stopColor="#05060a" stopOpacity=".95" />
        </radialGradient>
      </defs>

      {/* 床と壁 */}
      <rect width="160" height="100" fill="url(#abyss-scene-tile)" />
      <rect width="160" height="24" fill="url(#abyss-scene-brick)" />

      {/* 壁のたいまつ */}
      <circle cx="40" cy="16" r="26" fill="url(#abyss-scene-warm)" />
      <rect x="39" y="14" width="2" height="7" fill="#5a3a1e" />
      <rect x="38" y="9" width="4" height="5" fill="#ff6a1f" />
      <rect x="39" y="10" width="2" height="3" fill="#ffd36b" />
      <circle cx="120" cy="16" r="26" fill="url(#abyss-scene-warm)" />
      <rect x="119" y="14" width="2" height="7" fill="#5a3a1e" />
      <rect x="118" y="9" width="4" height="5" fill="#ff6a1f" />
      <rect x="119" y="10" width="2" height="3" fill="#ffd36b" />

      {/* 帰還の輪 */}
      <ellipse cx="38" cy="78" rx="16" ry="7" fill="url(#abyss-scene-cold)" />
      <ellipse cx="38" cy="78" rx="9" ry="3.5" fill="none" stroke="#7fd4ff" />

      {/* ほかの人の墓標 */}
      <circle cx="112" cy="52" r="15" fill="url(#abyss-scene-cold)" />
      <path d="M107 58 V49 H108 V47 H116 V49 H117 V58 Z" fill="#4a5068" />
      <rect x="111" y="49" width="2" height="6" fill="#2c3042" />
      <rect x="109" y="51" width="6" height="2" fill="#2c3042" />
      <circle cx="132" cy="80" r="12" fill="url(#abyss-scene-cold)" />
      <path d="M128 85 V78 H129 V76 H135 V78 H136 V85 Z" fill="#4a5068" />

      {/* ランタンを持った主人公 */}
      <circle cx="78" cy="60" r="24" fill="url(#abyss-scene-warm)" />
      <rect x="75" y="53" width="6" height="2" fill="#9aa3b8" />
      <rect x="74" y="55" width="8" height="4" fill="#c7cede" />
      <rect x="76" y="56" width="1" height="2" fill="#07080d" />
      <rect x="79" y="56" width="1" height="2" fill="#07080d" />
      <rect x="74" y="59" width="8" height="5" fill="#3b5bdb" />
      <rect x="75" y="64" width="2" height="2" fill="#2a2e3e" />
      <rect x="79" y="64" width="2" height="2" fill="#2a2e3e" />
      <rect x="83" y="60" width="3" height="3" fill="#ffcf6b" />
      <rect x="70" y="57" width="1" height="7" fill="#cfd6e6" />

      {/* スライム */}
      <rect x="96" y="86" width="10" height="4" fill="#c2414b" />
      <rect x="98" y="84" width="6" height="2" fill="#c2414b" />
      <rect x="98" y="86" width="1" height="1" fill="#fff" />
      <rect x="102" y="86" width="1" height="1" fill="#fff" />

      {/* 明かりの届かない周り */}
      <rect width="160" height="100" fill="url(#abyss-scene-dark)" />
    </svg>
  );
}

// E: 地上の拠点から地下へ続く断面図。右寄せで描き、左は文字を置くために暗くする（ホームのヒーロー用）
export function AbyssSectionArt() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 160 70"
      preserveAspectRatio="xMaxYMid slice"
      shapeRendering="crispEdges"
      className="absolute inset-0 size-full"
    >
      <defs>
        <linearGradient id="abyss-section-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d2a4a" />
          <stop offset="1" stopColor="#3a3a5e" />
        </linearGradient>
        <linearGradient id="abyss-section-fade" x1="0" x2="1">
          <stop offset="0" stopColor="#05060a" />
          <stop offset=".42" stopColor="#05060a" stopOpacity=".85" />
          <stop offset=".6" stopColor="#05060a" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="abyss-section-fire">
          <stop offset="0" stopColor="#ffb35c" stopOpacity=".6" />
          <stop offset="1" stopColor="#ffb35c" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="abyss-section-cold">
          <stop offset="0" stopColor="#8ec5ff" stopOpacity=".6" />
          <stop offset="1" stopColor="#8ec5ff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 地上（夜空・家・たき火） */}
      <rect width="160" height="12" fill="url(#abyss-section-sky)" />
      <rect x="140" y="2" width="1" height="1" fill="#fff" />
      <rect x="112" y="4" width="1" height="1" fill="#cbd5e1" />
      <rect x="96" y="7" width="8" height="5" fill="#2a2235" />
      <rect x="95" y="5" width="10" height="2" fill="#3b2f44" />
      <rect x="99" y="9" width="2" height="2" fill="#ffcf6b" />
      <rect x="132" y="8" width="7" height="4" fill="#2a2235" />
      <rect x="131" y="6" width="9" height="2" fill="#3b2f44" />
      <circle cx="118" cy="11" r="7" fill="url(#abyss-section-fire)" />
      <rect x="117" y="9" width="2" height="2" fill="#ff6a1f" />
      <rect y="12" width="160" height="2" fill="#3f5a3a" />

      {/* 地下の層（深いほど色が変わる）と各階の通路 */}
      <rect y="14" width="160" height="11" fill="#2b2119" />
      <rect y="26" width="160" height="11" fill="#1c2b26" />
      <rect y="38" width="160" height="11" fill="#2e1717" />
      <rect y="50" width="160" height="10" fill="#152236" />
      <rect y="61" width="160" height="9" fill="#0d0a14" />
      <rect x="86" y="16" width="64" height="7" fill="#0f0c0a" />
      <rect x="76" y="28" width="70" height="7" fill="#0a1210" />
      <rect x="90" y="40" width="62" height="7" fill="#0f0707" />
      <rect x="80" y="52" width="66" height="6" fill="#090f19" />
      <rect x="98" y="63" width="50" height="5" fill="#060409" />

      {/* 階段 */}
      <rect x="124" y="12" width="2" height="4" fill="#0f0c0a" />
      <rect x="142" y="23" width="6" height="1" fill="#6b5a3a" />
      <rect x="140" y="24" width="4" height="4" fill="#6b5a3a" />
      <rect x="80" y="35" width="6" height="1" fill="#6b5a3a" />
      <rect x="84" y="36" width="4" height="4" fill="#6b5a3a" />
      <rect x="144" y="47" width="6" height="1" fill="#6b5a3a" />
      <rect x="142" y="48" width="4" height="4" fill="#6b5a3a" />
      <rect x="84" y="58" width="6" height="1" fill="#6b5a3a" />
      <rect x="88" y="59" width="4" height="4" fill="#6b5a3a" />

      {/* 主人公と、各階の墓標 */}
      <circle cx="112" cy="20" r="5" fill="url(#abyss-section-fire)" />
      <rect x="110" y="18" width="3" height="2" fill="#c7cede" />
      <rect x="110" y="20" width="3" height="3" fill="#3b5bdb" />
      <rect x="113" y="20" width="1" height="1" fill="#ffcf6b" />
      {SECTION_GRAVES.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x + 1} cy={y + 1} r="5" fill="url(#abyss-section-cold)" />
          <rect x={x} y={y} width="3" height="4" fill="#4a5068" />
        </g>
      ))}

      <rect width="160" height="70" fill="url(#abyss-section-fade)" />
    </svg>
  );
}

const SECTION_GRAVES = [
  [99, 31],
  [131, 43],
  [107, 54],
  [125, 64],
] as const;

// G: 光る墓標が奥まで並ぶ広間と、ランタンを持った主人公（ホームのヒーロー用）
export function AbyssFieldArt() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 160 80"
      preserveAspectRatio="xMaxYMid slice"
      shapeRendering="crispEdges"
      className="absolute inset-0 size-full"
    >
      <defs>
        <linearGradient id="abyss-field-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b0d16" />
          <stop offset="1" stopColor="#141826" />
        </linearGradient>
        <radialGradient id="abyss-field-cold">
          <stop offset="0" stopColor="#8ec5ff" stopOpacity=".45" />
          <stop offset="1" stopColor="#8ec5ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="abyss-field-warm">
          <stop offset="0" stopColor="#ffb35c" stopOpacity=".5" />
          <stop offset="1" stopColor="#ffb35c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="abyss-field-fade" x1="0" x2="1">
          <stop offset="0" stopColor="#05060a" />
          <stop offset=".36" stopColor="#05060a" stopOpacity=".9" />
          <stop offset=".58" stopColor="#05060a" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width="160" height="80" fill="#05060a" />
      <rect y="30" width="160" height="50" fill="url(#abyss-field-floor)" />
      <rect y="30" width="160" height="0.5" fill="#1c2133" />

      {/* 奥ほど小さく暗い墓標 */}
      {FIELD_ROWS.flatMap((row) =>
        row.xs.map((x) => (
          <g key={`${row.y}-${x}`} opacity={row.opacity}>
            <circle cx={x} cy={row.y + row.size * 0.6} r={row.size * 2} fill="url(#abyss-field-cold)" />
            <rect x={x - row.size / 2} y={row.y} width={row.size} height={row.size * 1.3} fill="#4a5068" />
            <rect x={x - row.size / 2} y={row.y} width={row.size} height={row.size * 0.2} fill="#7b84a3" />
          </g>
        )),
      )}

      {/* ランタンを持った主人公 */}
      <circle cx="110" cy="64" r="16" fill="url(#abyss-field-warm)" />
      <rect x="107" y="58" width="6" height="2" fill="#c7cede" />
      <rect x="107" y="60" width="6" height="4" fill="#3b5bdb" />
      <rect x="107" y="64" width="2" height="2" fill="#2a2e3e" />
      <rect x="111" y="64" width="2" height="2" fill="#2a2e3e" />
      <rect x="114" y="61" width="2" height="2" fill="#ffcf6b" />

      <rect width="160" height="80" fill="url(#abyss-field-fade)" />
    </svg>
  );
}

const FIELD_ROWS = [
  { y: 31, size: 1, opacity: 0.35, xs: [70, 78, 86, 94, 102, 110, 118, 126, 134, 142, 150] },
  { y: 34, size: 1.5, opacity: 0.5, xs: [74, 85, 96, 107, 118, 129, 140, 151] },
  { y: 39, size: 2.5, opacity: 0.65, xs: [68, 82, 100, 124, 138, 152] },
  { y: 46, size: 3.5, opacity: 0.8, xs: [76, 94, 134, 148] },
  { y: 55, size: 5, opacity: 0.95, xs: [84, 140] },
  { y: 64, size: 7, opacity: 1, xs: [128] },
] as const;
