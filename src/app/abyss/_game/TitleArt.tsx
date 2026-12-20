// スタート画面の背景（暗くしたダンジョン）。松明・墓標の光が揺らぎ、ときどき冒険者が下を横切り、スライムとコウモリが動く。
// 動きは abyss.css の .abyss-title-art の中で付けていて、動きを減らす設定の人と「画面の揺れ・光を抑える」の人には止める。
// 仮の絵で、本番ではゲームのドット絵に合わせて描き直す（doc-repo/06-games/abyss/README.md の「ゲームの画面のスタート画面」）
export function TitleArt() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 160 100"
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
      className="abyss-title-art"
    >
      <defs>
        <pattern id="abyss-title-tile" width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill="#161a26" />
          <rect width="8" height="1" fill="#0d0f17" />
          <rect width="1" height="8" fill="#0d0f17" />
        </pattern>
        <pattern id="abyss-title-brick" width="12" height="6" patternUnits="userSpaceOnUse">
          <rect width="12" height="6" fill="#222739" />
          <rect width="12" height="1" fill="#141826" />
          <rect x="6" width="1" height="3" fill="#141826" />
          <rect y="3" width="12" height="1" fill="#141826" />
        </pattern>
        <radialGradient id="abyss-title-warm">
          <stop offset="0" stopColor="#ffb35c" stopOpacity=".5" />
          <stop offset="1" stopColor="#ffb35c" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="abyss-title-cold">
          <stop offset="0" stopColor="#8ec5ff" stopOpacity=".45" />
          <stop offset="1" stopColor="#8ec5ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="abyss-title-dark" cx=".5" cy=".5" r=".7">
          <stop offset=".15" stopColor="#05060a" stopOpacity=".55" />
          <stop offset="1" stopColor="#05060a" stopOpacity=".97" />
        </radialGradient>
      </defs>

      {/* 床と壁 */}
      <rect width="160" height="100" fill="url(#abyss-title-tile)" />
      <rect width="160" height="24" fill="url(#abyss-title-brick)" />

      {/* 壁の松明（灯りと炎が揺らぐ） */}
      <circle className="fx glow" cx="24" cy="16" r="26" fill="url(#abyss-title-warm)" />
      <rect x="23" y="14" width="2" height="7" fill="#5a3a1e" />
      <rect className="flame" x="22" y="9" width="4" height="5" fill="#ff6a1f" />
      <rect x="23" y="10" width="2" height="3" fill="#ffd36b" />
      <circle className="fx glow late" cx="136" cy="16" r="26" fill="url(#abyss-title-warm)" />
      <rect x="135" y="14" width="2" height="7" fill="#5a3a1e" />
      <rect className="flame late" x="134" y="9" width="4" height="5" fill="#ff6a1f" />
      <rect x="135" y="10" width="2" height="3" fill="#ffd36b" />

      {/* ほかの人の墓標（青い光がゆっくり明滅する） */}
      <circle className="soul" cx="22" cy="74" r="14" fill="url(#abyss-title-cold)" />
      <path d="M18 80 V71 H19 V69 H25 V71 H26 V80 Z" fill="#4a5068" />
      <rect x="21" y="71" width="2" height="6" fill="#2c3042" />
      <rect x="19.5" y="72.5" width="5" height="1.5" fill="#2c3042" />
      <circle
        className="soul"
        style={{ animationDelay: "-1.5s" }}
        cx="140"
        cy="68"
        r="14"
        fill="url(#abyss-title-cold)"
      />
      <path d="M136 74 V65 H137 V63 H143 V65 H144 V74 Z" fill="#4a5068" />
      <circle
        className="soul"
        style={{ animationDelay: "-3s" }}
        cx="120"
        cy="88"
        r="10"
        fill="url(#abyss-title-cold)"
      />
      <path d="M117 92 V86 H118 V85 H122 V86 H123 V92 Z" fill="#4a5068" />

      {/* スライム（右の墓標のそばで、ときどき跳ねる） */}
      <g className="fx slime">
        <rect x="148" y="85" width="7" height="4" fill="#4fbf6a" />
        <rect x="149" y="84" width="5" height="1" fill="#4fbf6a" />
        <rect x="149" y="85" width="1" height="1" fill="#07080d" />
        <rect x="152" y="85" width="1" height="1" fill="#07080d" />
        <rect x="150" y="84" width="2" height="1" fill="#9be8a8" />
      </g>

      {/* コウモリ（左の松明のそばを飛ぶ） */}
      <g className="bat">
        <g className="fx wing">
          <rect x="34" y="33" width="3" height="1" fill="#6a5a86" />
          <rect x="40" y="33" width="3" height="1" fill="#6a5a86" />
          <rect x="33" y="32" width="1" height="1" fill="#6a5a86" />
          <rect x="43" y="32" width="1" height="1" fill="#6a5a86" />
        </g>
        <rect x="37" y="32" width="3" height="3" fill="#3e3352" />
        <rect x="37" y="33" width="1" height="1" fill="#ff5f5f" />
        <rect x="39" y="33" width="1" height="1" fill="#ff5f5f" />
      </g>

      {/* 周りを暗くする（中央のタイトルとメニューを読みやすくする） */}
      <rect width="160" height="100" fill="url(#abyss-title-dark)" />

      {/* ときどき通り過ぎる冒険者。暗がりの上に描き、ランタンで周りが照らされる */}
      <g className="walker">
        <g className="bob">
          <circle className="fx glow" cx="8" cy="84" r="12" fill="url(#abyss-title-warm)" />
          <rect x="3" y="78" width="6" height="2" fill="#9aa3b8" />
          <rect x="2" y="80" width="8" height="4" fill="#c7cede" />
          <rect x="7" y="81" width="1" height="2" fill="#07080d" />
          <rect x="2" y="84" width="8" height="5" fill="#3b5bdb" />
          <rect x="3" y="89" width="2" height="2" fill="#2a2f42" />
          <rect x="7" y="89" width="2" height="2" fill="#2a2f42" />
          <rect x="10" y="84" width="2" height="1" fill="#5a3a1e" />
          <rect x="11" y="85" width="3" height="3" fill="#ffb347" />
          <rect x="12" y="86" width="1" height="1" fill="#fff2c2" />
        </g>
      </g>
    </svg>
  );
}
