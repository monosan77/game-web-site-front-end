export type PageItem = number | "ellipsis";

// 表示するページ番号の並びを作る（例: 1 2 3 … 12 / 1 … 5 6 7 … 12）
// 先頭・末尾・現在ページの前後を表示し、間が空くところは「…」にする
export function getPageItems(current: number, total: number): PageItem[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages = new Set([1, total, current - 1, current, current + 1]);
  if (current <= 3) [2, 3].forEach((p) => pages.add(p));
  if (current >= total - 2) [total - 2, total - 1].forEach((p) => pages.add(p));

  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const items: PageItem[] = [];
  sorted.forEach((page, i) => {
    if (i > 0 && page - sorted[i - 1] > 1) items.push("ellipsis");
    items.push(page);
  });
  return items;
}
