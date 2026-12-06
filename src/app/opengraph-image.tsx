import { ImageResponse } from "next/og";

// SNS などで共有したときの画像（サイト共通）。詳細画面はゲーム・ツールのサムネイルを使う（lib/seo.ts）。
// next/og が同梱するフォントは英字のみのため、文字は英字にする（サイト名「ピコプラ」は Pikopla と書く）
export const alt = "ピコプラ";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// lucide-react の Gamepad2（components/layout/Logo.tsx のロゴと同じ）
function Gamepad({ size: iconSize }: { size: number }) {
  return (
    <svg
      width={iconSize}
      height={iconSize}
      viewBox="0 0 24 24"
      fill="none"
      stroke="#fff"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="6" x2="10" y1="11" y2="11" />
      <line x1="8" x2="8" y1="9" y2="13" />
      <line x1="15" x2="15.01" y1="12" y2="12" />
      <line x1="18" x2="18.01" y1="10" y2="10" />
      <path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z" />
    </svg>
  );
}

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 40,
        background: "linear-gradient(135deg, rgb(43, 127, 255) 0%, rgb(79, 57, 246) 100%)",
        color: "#fff",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 200,
          height: 200,
          borderRadius: 64,
          background: "rgba(255, 255, 255, 0.16)",
        }}
      >
        <Gamepad size={120} />
      </div>
      <div style={{ display: "flex", fontSize: 120, fontWeight: 700, letterSpacing: -3 }}>Pikopla</div>
      <div style={{ display: "flex", fontSize: 40, opacity: 0.9 }}>Free browser games &amp; tools</div>
    </div>,
    size,
  );
}
