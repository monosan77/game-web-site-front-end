"use client";

import { useState, type CSSProperties } from "react";

// 紙吹雪の色（明るい盤面でも暗い盤面でも目立つ色）
const CONFETTI_COLORS = ["#facc15", "#f43f5e", "#38bdf8", "#a3e635", "#fb923c", "#ffffff"];

// クリア・達成のときに舞う紙吹雪（ゲームで共通。ソリティアのクリアで追加）。
// 親の要素（relative・overflow-hidden）いっぱいに重ね、出たときに1回だけ位置と動きを決める。動きを減らす設定では出さない
export function Confetti({ count }: { count: number }) {
  const [pieces] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      left: 15 + Math.random() * 70,
      size: 6 + Math.random() * 5,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      delay: Math.random() * 250,
      dx: (Math.random() - 0.5) * 260,
      up: -(60 + Math.random() * 140),
      dy: 220 + Math.random() * 280,
      rot: (Math.random() - 0.5) * 1080,
    })),
  );
  return (
    <div className="pointer-events-none absolute inset-0 z-[1900] overflow-hidden motion-reduce:hidden">
      {pieces.map((piece, i) => (
        <span
          key={i}
          className="absolute top-[35%] animate-confetti rounded-[2px]"
          style={
            {
              left: `${piece.left}%`,
              width: piece.size,
              height: piece.size * 0.6,
              background: piece.color,
              animationDelay: `${piece.delay}ms`,
              "--dx": `${piece.dx}px`,
              "--up": `${piece.up}px`,
              "--dy": `${piece.dy}px`,
              "--rot": `${piece.rot}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
