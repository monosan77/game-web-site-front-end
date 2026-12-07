import { useEffect, useRef } from "react";

type CpuTurnOptions<M> = {
  // CPU の手番ごとに変わる番号。CPU の手番でないとき（プレイヤーの番・対戦の終わり）は null。
  // 相手がパスして CPU が続けて打つときも、番号を変えれば次の手を考え始める
  turnId: number | null;
  // 手を決める（同期の計算）。ここで返した手が onMove に渡る
  think: () => M;
  onMove: (move: M) => void;
  // 打つまでの時間（ms）。この範囲からランダムに決める。計算にかかった時間も含める
  delayMs: [number, number];
  // この手番だけ待ち時間を足す（ms。パスの表示を読ませたいときなど）
  extraDelayMs?: number;
};

// 計算を始める前に、プレイヤーの手の表示（石を置いた・返った）を先に描かせる時間（ms）
const RENDER_BEFORE_THINK_MS = 30;

// CPU と順番に打つゲームの、CPU の手番。少し「考えて」から打つ（すぐに打たれると、何が起きたか分かりにくいため）。
// CPU の手番の間に操作を受け付けないのはゲーム側で行う（手番の state を見る）。
// リスタートでコンポーネントが作り直されたら、考えている途中の手は捨てる
export function useCpuTurn<M>({ turnId, think, onMove, delayMs, extraDelayMs = 0 }: CpuTurnOptions<M>) {
  const latest = useRef({ think, onMove, delayMs, extraDelayMs });
  useEffect(() => {
    latest.current = { think, onMove, delayMs, extraDelayMs };
  }, [think, onMove, delayMs, extraDelayMs]);

  useEffect(() => {
    if (turnId === null) return;
    const { delayMs: range, extraDelayMs: extra } = latest.current;
    const total = range[0] + Math.random() * (range[1] - range[0]) + extra;
    let moveTimer: number | undefined;
    const thinkTimer = window.setTimeout(() => {
      const startedAt = performance.now();
      const move = latest.current.think();
      const spent = performance.now() - startedAt + RENDER_BEFORE_THINK_MS;
      moveTimer = window.setTimeout(() => latest.current.onMove(move), Math.max(0, total - spent));
    }, RENDER_BEFORE_THINK_MS);
    return () => {
      window.clearTimeout(thinkTimer);
      window.clearTimeout(moveTimer);
    };
  }, [turnId]);
}
