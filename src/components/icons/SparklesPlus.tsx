import { createLucideIcon } from "lucide-react";

// Figma で使われている旧版 Lucide の Sparkles（左下が「＋」）。
// 現行の lucide-react の Sparkles は形状が変わっているため、旧版のパスで定義する。
// lucide-react の他アイコンと同じく size / color / strokeWidth などの props を受け付ける。
export const SparklesPlus = createLucideIcon("sparkles-plus", [
  [
    "path",
    {
      d: "M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z",
      key: "star",
    },
  ],
  ["path", { d: "M20 3v4", key: "plus-top-v" }],
  ["path", { d: "M22 5h-4", key: "plus-top-h" }],
  ["path", { d: "M4 17v2", key: "plus-bottom-v" }],
  ["path", { d: "M5 18H3", key: "plus-bottom-h" }],
]);
