import { DotGothic16 } from "next/font/google";

// 深淵の墓標の文字（ドット絵に合うフォント）。入口のページとゲームの画面で使う
export const dotGothic = DotGothic16({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-dotgothic",
});
