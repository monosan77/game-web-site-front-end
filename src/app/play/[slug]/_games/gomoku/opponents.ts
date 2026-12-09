// CPU の相手（何戦目にどの強さが出るか）
//   attack / defense: 1手の評価で、攻め（自分の並びを伸ばす）と守り（相手の並びをつぶす）の重み
//   depth: 何手先まで読むか（1 は読まない）。width: 読むときに、1手ごとに調べる候補の数
//   margin: 評価がいちばん良い手からこの差までの手は、同じくらい良い手としてランダムに選ぶ（同じ手順で勝てないように）
//   randomRate: この割合で、良さそうな手の上位6つからランダムに打つ（弱い相手だけ）
//   missBlockRate: あと1つで勝たれる並びを見落とす割合（いちばん弱い相手だけ）
export type Opponent = {
  name: string;
  attack: number;
  defense: number;
  depth: number;
  width: number;
  margin: number;
  randomRate: number;
  missBlockRate: number;
};

export const OPPONENTS: Opponent[] = [
  { name: "はじめて", attack: 1, defense: 0.5, depth: 1, width: 0, margin: 30, randomRate: 0.4, missBlockRate: 0.3 },
  { name: "まもり", attack: 0.7, defense: 1.2, depth: 1, width: 0, margin: 20, randomRate: 0, missBlockRate: 0 },
  { name: "せめ", attack: 1.1, defense: 1, depth: 2, width: 7, margin: 40, randomRate: 0, missBlockRate: 0 },
  { name: "さきよみ", attack: 1, defense: 1.1, depth: 3, width: 8, margin: 20, randomRate: 0, missBlockRate: 0 },
  { name: "マスター", attack: 1, defense: 1.1, depth: 5, width: 6, margin: 10, randomRate: 0, missBlockRate: 0 },
];

// 最初の対戦。動作確認で強い相手から始めたいときに変える（公開時は 1）
export const START_MATCH = 1;

// 何戦目（1 始まり）の相手。最後の相手のあとは、同じ強さがずっと続く
export function opponentAt(match: number): Opponent {
  return OPPONENTS[Math.min(match, OPPONENTS.length) - 1];
}
