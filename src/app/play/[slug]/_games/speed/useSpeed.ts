import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  FRESH_MS,
  GAME_OVER_DELAY_MS,
  GRACE_MS,
  HAND_SIZE,
  HINT_MS,
  IDLE_FLIP_MS,
  LIVES,
  LOCK_MS,
  OPENING_CALL_MS,
  RIVALS,
  STUCK_CALL_MS,
  THINK_REACTION,
} from "@/app/play/[slug]/_games/speed/constants";
import {
  cardPoints,
  deal,
  flip,
  isNext,
  moveForSlot,
  movesOf,
  play,
  remaining,
  rivalMove,
  thinkRate,
  thinkTime,
  topOf,
  winPoints,
  type Table,
} from "@/app/play/[slug]/_games/speed/logic";
import {
  playCall,
  playCard,
  playChampion,
  playFlip,
  playFoul,
  playLose,
  playRivalCard,
  playWin,
} from "@/app/play/[slug]/_games/speed/sounds";

// ready: 始める前 / call: 「せーの」でめくるのを待つ / playing: 対戦中 / won: 勝って次の相手を待つ / lost: 負けて、もう一度同じ相手と戦うのを待つ / over: 終わり
export type SpeedPhase = "ready" | "call" | "playing" | "won" | "lost" | "over";

export type SpeedView = {
  phase: SpeedPhase;
  table: Table;
  // 何人目の相手か（0 始まり）
  round: number;
  score: number;
  // 勝った人数と、直前の勝ちで入った点
  wins: number;
  // あと何回負けたら終わりか
  lives: number;
  bonus: number;
  // はじめの「せーの」か（両方出せなくなったときと文言を分ける）
  opening: boolean;
  // お手つきで出せない間
  locked: boolean;
  // おけなかった札の位置と、その回数（ゆらす演出をやり直すため）
  refused: { slot: number; count: number } | null;
  // 教えている札の位置
  hint: number | null;
};

const MAX_FRAME_MS = 100;

const newView = (): SpeedView => ({
  phase: "ready",
  table: deal(),
  round: 0,
  score: 0,
  wins: 0,
  lives: LIVES,
  bonus: 0,
  opening: true,
  locked: false,
  refused: null,
  hint: null,
});

export function useSpeed({ onScoreChange, onGameOver, paused }: GameProps) {
  const [initial] = useState(newView);
  const [view, setView] = useState(initial);
  const viewRef = useRef(initial);
  // 時計（ms）。一時停止の間は進めない。ほかの値は、この時計での時刻
  const clock = useRef({
    now: 0,
    flipAt: 0,
    lockUntil: 0,
    // 相手が次に出すまでの残り
    think: 0,
    // 相手が直前に出せる札を持っていたか
    couldMove: false,
    // 台札が最後に変わった時刻と、変わる前のいちばん上の札
    changedAt: 0,
    before: [undefined, undefined] as (number | undefined)[],
    beforeAt: [-GRACE_MS, -GRACE_MS],
    // 手札が補充された時刻
    filledAt: Array.from({ length: HAND_SIZE }, () => -FRESH_MS),
    // 自分が続けて出した枚数（音の高さに使う）と、最後に出した時刻
    streak: 0,
    playedAt: -10000,
  });

  const pausedRef = useRef(paused);
  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    pausedRef.current = paused;
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [paused, onScoreChange, onGameOver]);

  const overTimerRef = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (overTimerRef.current !== null) window.clearTimeout(overTimerRef.current);
    },
    [],
  );

  const update = useCallback((changes: Partial<SpeedView>) => {
    viewRef.current = { ...viewRef.current, ...changes };
    setView(viewRef.current);
  }, []);

  const call = useCallback(
    (opening: boolean) => {
      const c = clock.current;
      c.flipAt = c.now + (opening ? OPENING_CALL_MS : STUCK_CALL_MS);
      playCall();
      update({ phase: "call", opening, hint: null });
    },
    [update],
  );

  const finish = useCallback(
    (score: number) => {
      update({ phase: "over", locked: false, hint: null });
      overTimerRef.current = window.setTimeout(() => callbacksRef.current.onGameOver(score), GAME_OVER_DELAY_MS);
    },
    [update],
  );

  // 台札が変わったことを記録する
  const noteChange = useCallback((before: Table, after: Table) => {
    const c = clock.current;
    c.changedAt = c.now;
    before.piles.forEach((pile, i) => {
      if (topOf(pile) === topOf(after.piles[i])) return;
      c.before[i] = topOf(pile);
      c.beforeAt[i] = c.now;
    });
  }, []);

  const start = useCallback(() => {
    if (viewRef.current.phase !== "ready") return;
    primeAudio();
    call(true);
  }, [call]);

  const nextRound = useCallback(() => {
    const { phase, round } = viewRef.current;
    if ((phase !== "won" && phase !== "lost") || pausedRef.current) return;
    primeAudio();
    clock.current.lockUntil = 0;
    update({ table: deal(), round: phase === "won" ? round + 1 : round, locked: false, refused: null });
    call(true);
  }, [call, update]);

  const running = view.phase === "call" || view.phase === "playing";
  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let last = performance.now();
    const loop = (time: number) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min(MAX_FRAME_MS, time - last);
      last = time;
      if (pausedRef.current) return;
      const c = clock.current;
      c.now += dt;
      const { phase, table, round, locked, hint, score, lives } = viewRef.current;
      if (locked && c.now >= c.lockUntil) update({ locked: false });

      if (phase === "call") {
        if (c.now < c.flipAt) return;
        const next = flip(table);
        noteChange(table, next);
        c.think = thinkTime(round);
        c.couldMove = true;
        playFlip();
        update({ table: next, phase: "playing" });
        return;
      }
      if (phase !== "playing") return;

      const mine = movesOf(table, "player");
      const theirs = movesOf(table, "rival");
      const idle = c.now - c.changedAt;
      if (theirs.length === 0) {
        c.couldMove = false;
        if (mine.length === 0) {
          // 最後に出した札が台札に届いてから声をかける
          if (idle > 250) call(false);
          return;
        }
        if (idle > IDLE_FLIP_MS) {
          call(false);
          return;
        }
      } else {
        // 出せる札が急にできても、見てから動くまでの間をあける
        if (!c.couldMove) c.think = Math.max(c.think, thinkTime(round) * THINK_REACTION);
        c.couldMove = true;
        c.think -= dt * thinkRate(round, mine.length === 0);
        const move = c.think <= 0 ? rivalMove(table, round) : null;
        if (move) {
          const next = play(table, "rival", move);
          noteChange(table, next);
          c.think = thinkTime(round);
          playRivalCard();
          update({ table: next, hint: null });
          if (remaining(next.rival) === 0) {
            playLose();
            update({ lives: lives - 1 });
            if (lives > 1) update({ phase: "lost", locked: false });
            else finish(score);
          }
          return;
        }
      }
      if (hint === null && idle > HINT_MS && mine.length > 0) update({ hint: mine[0].slot });
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [running, call, finish, noteChange, update]);

  const choose = useCallback(
    (slot: number) => {
      primeAudio();
      const { phase, table, round, score, locked, refused, wins } = viewRef.current;
      const c = clock.current;
      const card = table.player.hand[slot];
      if (phase !== "playing" || pausedRef.current || locked || card === null) return;
      if (c.now - c.filledAt[slot] < FRESH_MS) return;

      const move = moveForSlot(table, slot);
      if (!move) {
        const count = (refused?.count ?? 0) + 1;
        // 相手に先を越された直後なら、お手つきにはしない
        const late = c.before.some((top, i) => c.now - c.beforeAt[i] < GRACE_MS && isNext(card, top));
        if (!late) {
          c.lockUntil = c.now + LOCK_MS;
          playFoul();
        }
        update({ refused: { slot, count }, locked: !late });
        return;
      }

      const next = play(table, "player", move);
      noteChange(table, next);
      c.filledAt[slot] = c.now;
      c.streak = c.now - c.playedAt < 1600 ? c.streak + 1 : 0;
      c.playedAt = c.now;
      playCard(c.streak);
      const left = remaining(next.rival);
      const won = remaining(next.player) === 0;
      const bonus = won ? winPoints(round, left) : 0;
      const total = score + cardPoints(round) + bonus;
      update({ table: next, score: total, hint: null, refused: null });
      callbacksRef.current.onScoreChange(total);
      if (!won) return;
      if (round + 1 < RIVALS.length) {
        playWin();
        update({ phase: "won", wins: wins + 1, bonus });
      } else {
        playChampion();
        update({ wins: wins + 1, bonus });
        finish(total);
      }
    },
    [finish, noteChange, update],
  );

  // 1〜4 と D・F・J・K で、左から順に手札を出す
  useEffect(() => {
    const keys = ["1", "2", "3", "4", "d", "f", "j", "k"];
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      const index = keys.indexOf(event.key.toLowerCase());
      if (index >= 0) choose(index % HAND_SIZE);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [choose]);

  return { view, start, nextRound, choose };
}
