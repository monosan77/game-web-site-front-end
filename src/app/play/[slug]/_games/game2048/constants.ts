// タイルの配色。数字が大きいほど濃く・鮮やかにし、2048 は光らせて特別感を出す
const TILE_STYLES: Record<number, string> = {
  2: "bg-slate-100 text-slate-700",
  4: "bg-slate-200 text-slate-700",
  8: "bg-sky-200 text-sky-900",
  16: "bg-sky-400 text-white",
  32: "bg-blue-500 text-white",
  64: "bg-blue-600 text-white",
  128: "bg-indigo-500 text-white shadow-md shadow-indigo-500/30",
  256: "bg-violet-500 text-white shadow-md shadow-violet-500/30",
  512: "bg-purple-600 text-white shadow-lg shadow-purple-600/30",
  1024: "bg-orange-500 text-white shadow-lg shadow-orange-500/40",
  2048: "bg-gradient-to-br from-amber-300 to-amber-500 text-white shadow-[0_0_24px_rgba(251,191,36,0.7)] ring-2 ring-amber-200",
};

// この数字以上の合体で、盤面を弾ませてきらめきの音を足す
export const BIG_MERGE_VALUE = 128;
// 2048 に到達したときの紙吹雪の数
export const WIN_CONFETTI_COUNT = 60;

// 2048 を超えたタイル
const SUPER_TILE_STYLE = "bg-slate-900 text-amber-300 shadow-lg shadow-slate-900/40";

export function tileStyle(value: number): string {
  return TILE_STYLES[value] ?? SUPER_TILE_STYLE;
}

// 桁数に応じた文字サイズ（盤面の幅に対する割合。盤面は @container）
export function tileFontSize(value: number): string {
  const digits = String(value).length;
  if (digits <= 2) return "11cqw";
  if (digits === 3) return "9cqw";
  if (digits === 4) return "7cqw";
  return "5.5cqw";
}
