import type { MetadataRoute } from "next";

// スマホの「ホーム画面に追加」で使う情報。アイコンは scripts/generate-icons.mjs で作る
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PlayHub",
    short_name: "PlayHub",
    description: "ブラウザだけで遊べるパズルゲームと便利なツールを収録したプラットフォーム",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#4f39f6",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
