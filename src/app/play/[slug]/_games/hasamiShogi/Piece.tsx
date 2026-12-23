import { useId } from "react";

// 将棋の駒（五角形の木の駒）。side 2（コンピューター）は駒の向きを逆にして、赤で「と」を書く（文字は読みやすいように正しい向き）
export function Piece({ side, small = false }: { side: 1 | 2; small?: boolean }) {
  const id = useId();
  return (
    <svg
      viewBox="0 0 40 44"
      className={small ? "size-full" : "size-[86%] drop-shadow-[0_2px_1.5px_rgba(60,30,5,0.45)]"}
      aria-hidden
    >
      <defs>
        <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbe3ae" />
          <stop offset="0.55" stopColor="#ecc581" />
          <stop offset="1" stopColor="#cf9a52" />
        </linearGradient>
        <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.65" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g transform={side === 2 ? "rotate(180 20 22)" : undefined}>
        {/* 駒の厚み */}
        <path d="M20 3 L33 9 L37 41 L3 41 L7 9 Z" fill="#a8743a" transform="translate(0 2)" />
        <path d="M20 3 L33 9 L37 41 L3 41 L7 9 Z" fill={`url(#${id}-wood)`} stroke="#9c6a32" strokeWidth="1" />
        {/* 木目 */}
        <path
          d="M10 16 Q20 13 31 17 M8 26 Q20 22 33 27 M6 35 Q20 32 35 36"
          fill="none"
          stroke="#c4904a"
          strokeOpacity="0.35"
          strokeWidth="0.8"
        />
        <path d="M20 4.5 L32 10 L33.5 22 L6.5 22 L8 10 Z" fill={`url(#${id}-shine)`} />
      </g>
      <text
        x="20"
        y={side === 2 ? 27 : 32}
        textAnchor="middle"
        fontSize="19"
        fontWeight="700"
        fontFamily="'Hiragino Mincho ProN','Yu Mincho','Noto Serif JP',serif"
        fill={side === 1 ? "#1d1208" : "#b3121c"}
      >
        {side === 1 ? "歩" : "と"}
      </text>
    </svg>
  );
}
