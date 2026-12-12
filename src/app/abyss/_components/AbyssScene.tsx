// 入口のページの絵（ダンジョンの一場面）。コードで描いたドット絵で、飾りなので読み上げない。
// 本番ではゲーム画面の動画に差し替える予定（doc-repo/06-games/abyss/README.md の「入口のページ」）。
// グラデーションの id はページの中で1回だけ使う前提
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
