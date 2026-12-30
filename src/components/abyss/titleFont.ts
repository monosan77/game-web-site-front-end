import localFont from "next/font/local";

// ホームのヒーローの題名「深淵の墓標」だけに使う、その5文字だけの DotGothic16（1.4KB）。
// font.ts の next/font/google は日本語の文字の定義（CSS だけで約 34KB）をページの表示の前に読むため、ホームでは使わない。
// 題名の文字を変えるときは、次の CSS に出る URL からファイルを取り直す（ライセンスは fonts/OFL.txt）:
// https://fonts.googleapis.com/css2?family=DotGothic16&text=<使う文字>
export const dotGothicTitle = localFont({
  src: "./fonts/dotgothic16-title.woff2",
  weight: "400",
  // スマホの幅ではこの題名を出さないため、先読みしない
  preload: false,
});
