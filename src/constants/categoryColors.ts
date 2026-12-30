// カテゴリSlugごとのアクセントカラー。小さな文字の色と、白い文字を載せるボタンの背景の両方に使うため、
// 白との明るさの差が 4.5:1 以上の色にする（e2e/accessibility.spec.ts で確かめる）。未定義のカテゴリは DEFAULT_CATEGORY_COLOR を使う
export const CATEGORY_COLORS: Record<string, string> = {
  puzzle: "#5558e8",
  action: "#db2777",
  rhythm: "#b45309",
  brain: "#0275b3",
  tool: "#64748b",
};

export const DEFAULT_CATEGORY_COLOR = "#047857";
