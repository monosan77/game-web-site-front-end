// CPU の相手（何戦目にどの強さが出るか）
export type Opponent = {
  name: string;
  // マレットの速さの上限（px/s）
  speed: number;
  // 狙いを決め直す間隔（秒）。短いほど反応が速い
  think: number;
  // 狙いのずれの最大（論理座標）
  error: number;
  // 自分の陣地に来たパックを打ちに出るか（false なら、遅いパックを押し返すだけ）
  attack: boolean;
  // 壁で跳ね返る先まで読んで、パックの行き先に先回りするか
  predict: boolean;
  // あなたのマレットのいない側や、壁に当てて角度をつけて狙うか（false ならゴールの真ん中へ）
  aim: boolean;
};

export const OPPONENTS: Opponent[] = [
  { name: "のんびり", speed: 240, think: 0.3, error: 20, attack: false, predict: false, aim: false },
  { name: "かえし上手", speed: 360, think: 0.2, error: 14, attack: true, predict: false, aim: false },
  { name: "さきまわり", speed: 460, think: 0.14, error: 10, attack: true, predict: true, aim: false },
  { name: "ねらいうち", speed: 560, think: 0.1, error: 7, attack: true, predict: true, aim: true },
  { name: "チャンピオン", speed: 650, think: 0.07, error: 5, attack: true, predict: true, aim: true },
];

// 最後の相手のあと、1戦ごとに速さに足す割合と、その上限
export const ENDLESS_SPEED_STEP = 0.04;
export const ENDLESS_SPEED_MAX = 1.3;

// 最初の対戦。動作確認で強い相手から始めたいときに変える（公開時は 1）
export const START_MATCH = 1;

// 何戦目（1 始まり）の相手
export function opponentAt(match: number): Opponent {
  const last = OPPONENTS[OPPONENTS.length - 1];
  if (match <= OPPONENTS.length) return OPPONENTS[match - 1];
  const rate = Math.min(ENDLESS_SPEED_MAX, 1 + ENDLESS_SPEED_STEP * (match - OPPONENTS.length));
  return { ...last, speed: Math.round(last.speed * rate), think: last.think / rate };
}
