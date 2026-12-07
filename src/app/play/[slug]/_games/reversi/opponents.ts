// CPU の相手（何戦目にどの強さが出るか）
//   greedy: いちばん多く返せる手 / corner: 角を取り、角の隣を避ける（盤面の重みだけ）
//   search: depth 手先まで読む（盤面の重み＋打てる場所の数で評価）。残りのマスが endgame 以下なら最後まで読み切る
export type Opponent = {
  name: string;
  style: "greedy" | "corner" | "search";
  depth: number;
  endgame: number;
  // 評価がいちばん良い手からこの差までの手は、同じくらい良い手としてランダムに選ぶ（同じ手順で勝てないように）
  margin: number;
  // この割合で、置ける場所からランダムに打つ（弱い相手だけ）
  randomRate: number;
};

export const OPPONENTS: Opponent[] = [
  { name: "はじめて", style: "greedy", depth: 0, endgame: 0, margin: 0, randomRate: 0.25 },
  { name: "かどねらい", style: "corner", depth: 0, endgame: 0, margin: 4, randomRate: 0 },
  { name: "じわじわ", style: "search", depth: 1, endgame: 0, margin: 4, randomRate: 0 },
  { name: "さきよみ", style: "search", depth: 3, endgame: 8, margin: 3, randomRate: 0 },
  { name: "マスター", style: "search", depth: 4, endgame: 12, margin: 2, randomRate: 0 },
];

// 最初の対戦。動作確認で強い相手から始めたいときに変える（公開時は 1）
export const START_MATCH = 1;

// 何戦目（1 始まり）の相手。最後の相手のあとは、同じ強さがずっと続く
export function opponentAt(match: number): Opponent {
  return OPPONENTS[Math.min(match, OPPONENTS.length) - 1];
}
