import { useCallback, useRef, useState } from "react";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import { useStoredState } from "@/app/play/[slug]/_tools/useStoredState";
import { DRAW_GUARD_MS, DRAW_STORAGE_KEY, TEAM_COUNT_RANGE } from "@/app/play/[slug]/_tools/teamSplit/constants";
import { createDeck } from "@/app/play/[slug]/_tools/teamSplit/logic";
import { playDone, playReveal } from "@/app/play/[slug]/_tools/teamSplit/sounds";

type DrawSettings = { people: number; teamCount: number };

// setup: 人数とチーム数を選ぶ / hidden: 次の人が引くのを待つ / revealed: 引いた結果を見せている / done: 全員引き終わった
export type DrawPhase = "setup" | "hidden" | "revealed" | "done";

// 回し引き: 1台のスマホを回して、1人ずつくじを引く
export function useTeamDraw() {
  const [settings, setSettings] = useStoredState<DrawSettings>(DRAW_STORAGE_KEY, {
    people: 8,
    teamCount: TEAM_COUNT_RANGE.min,
  });
  const [deck, setDeck] = useState<number[]>([]);
  // 何人目まで引いたか（revealed のときは、今見せている人を含む）
  const [drawn, setDrawn] = useState(0);
  const [phase, setPhase] = useState<DrawPhase>("setup");
  // 結果を出した直後の連打で、見る前に次へ進まないようにする
  const guardUntilRef = useRef(0);

  const teamCount = Math.min(settings.teamCount, settings.people);

  const start = useCallback(() => {
    primeAudio();
    setDeck(createDeck(settings.people, teamCount));
    setDrawn(0);
    setPhase("hidden");
  }, [settings.people, teamCount]);

  // 今の人がくじを引く
  const draw = useCallback(() => {
    if (phase !== "hidden") return;
    primeAudio();
    setDrawn((n) => n + 1);
    setPhase("revealed");
    guardUntilRef.current = performance.now() + DRAW_GUARD_MS;
    playReveal(deck[drawn]);
  }, [phase, deck, drawn]);

  // 結果を隠して次の人へ（最後の人なら、まとめを出す）
  const next = useCallback(() => {
    if (phase !== "revealed" || performance.now() < guardUntilRef.current) return;
    if (drawn >= deck.length) {
      setPhase("done");
      playDone();
    } else {
      setPhase("hidden");
    }
  }, [phase, drawn, deck.length]);

  const reset = useCallback(() => {
    setPhase("setup");
    setDeck([]);
    setDrawn(0);
  }, []);

  return {
    settings,
    teamCount,
    setPeople: (people: number) => setSettings((current) => ({ ...current, people })),
    setTeamCount: (count: number) => setSettings((current) => ({ ...current, teamCount: count })),
    phase,
    deck,
    drawn,
    // 今見せているチーム（revealed のとき）
    currentTeam: phase === "revealed" ? deck[drawn - 1] : null,
    start,
    draw,
    next,
    reset,
  };
}
