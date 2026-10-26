import type { ComponentType } from "react";

// ツール本体の定義。ツールにはスコアや一時停止がないので、外枠（_components/ToolPlayView）はヘッダーと置き場所だけを受け持つ
export type ToolDefinition = {
  component: ComponentType;
  // 効果音があるか（ヘッダーに音のオン・オフボタンを出す）
  sound?: boolean;
};
