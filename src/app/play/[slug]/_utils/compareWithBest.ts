// 今回のスコアと、これまでの自己ベストとの関係。リザルトで「あと何点」などを出すために使う
export type BestComparison =
  // これまで記録がない
  | { kind: "first" }
  // 自己ベストを更新した
  | { kind: "new"; previousBest: number; diff: number }
  | { kind: "tie"; best: number }
  // 自己ベストに届かなかった。diff はあと何点か
  | { kind: "below"; best: number; diff: number };

// best はこのプレイより前の自己ベスト（記録がなければ 0、まだ分からなければ null）。比べられないときは null を返す
export function compareWithBest(score: number, best: number | null): BestComparison | null {
  if (best === null) {
    return null;
  }
  if (best === 0) {
    // 0点は記録に数えない（ランキングにも載らない）
    return score > 0 ? { kind: "first" } : null;
  }
  if (score > best) {
    return { kind: "new", previousBest: best, diff: score - best };
  }
  if (score === best) {
    return { kind: "tie", best };
  }
  return { kind: "below", best, diff: best - score };
}
