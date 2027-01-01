"use client";

import { useCallback, useLayoutEffect, useState, type ReactNode } from "react";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import { useBgm } from "@/app/play/[slug]/_sound/bgm";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { useStoredState } from "@/app/play/[slug]/_hooks/useStoredState";
import { BattleScreen, nextStageOf } from "@/app/play/[slug]/_games/outpost/BattleScreen";
import type { DifficultyKey } from "@/app/play/[slug]/_games/outpost/constants";
import type { Snapshot } from "@/app/play/[slug]/_games/outpost/logic";
import { BASE_SONG } from "@/app/play/[slug]/_games/outpost/music";
import {
  BATTLE_KEY,
  EMPTY_PROGRESS,
  isCleared,
  isOpen,
  PROGRESS_KEY,
  recordStars,
  type Progress,
} from "@/app/play/[slug]/_games/outpost/progress";
import { playBuy, playDeploy, playPick } from "@/app/play/[slug]/_games/outpost/sounds";
import { StageMap } from "@/app/play/[slug]/_games/outpost/StageMap";
import { STAGES, type Stage } from "@/app/play/[slug]/_games/outpost/stages";
import { UpgradeShop } from "@/app/play/[slug]/_games/outpost/UpgradeShop";

// 始めた対戦。id を変えると、同じステージでも最初から作り直す
type Fight = { id: number; stage: Stage; difficulty: DifficultyKey; snapshot: Snapshot | null };

export function OutpostGame({ paused, onRankedChange }: GameProps) {
  const [progress, setProgress] = useStoredState<Progress>(PROGRESS_KEY, EMPTY_PROGRESS);
  const [saved, setSaved] = useStoredState<Snapshot | null>(BATTLE_KEY, null);
  const [screen, setScreen] = useState<"map" | "shop" | "battle">("map");
  // はじめは、まだクリアしていない最初のステージを選んでおく
  const [stage, setStage] = useState<Stage>(
    () => STAGES.find((item, i) => isOpen(progress, i) && !isCleared(progress, item.id)) ?? STAGES[0],
  );
  const [difficulty, setDifficulty] = useState<DifficultyKey>("normal");
  const [fight, setFight] = useState<Fight | null>(null);

  // ステージの勝負はランキングに入れない（スコア欄を隠す）
  useLayoutEffect(() => onRankedChange(false), [onRankedChange]);

  const begin = (nextStage: Stage, nextDifficulty: DifficultyKey, snapshot: Snapshot | null) => {
    primeAudio();
    if (!snapshot) setSaved(null);
    setStage(nextStage);
    setDifficulty(nextDifficulty);
    setFight((prev) => ({ id: (prev?.id ?? 0) + 1, stage: nextStage, difficulty: nextDifficulty, snapshot }));
    setScreen("battle");
    playDeploy();
  };

  const handleWon = useCallback(
    (stars: number) => {
      if (fight) setProgress((prev) => recordStars(prev, fight.stage.id, fight.difficulty, stars));
    },
    [fight, setProgress],
  );

  if (screen === "battle" && fight) {
    const next = nextStageOf(fight.stage);
    return (
      <BattleScreen
        key={fight.id}
        stage={fight.stage}
        difficulty={fight.difficulty}
        upgrades={progress.upgrades}
        snapshot={fight.snapshot}
        paused={paused}
        onSave={setSaved}
        onWon={handleWon}
        onRetry={() => begin(fight.stage, fight.difficulty, null)}
        onMap={() => setScreen("map")}
        onNext={next && (() => begin(next, fight.difficulty, null))}
      />
    );
  }

  return (
    <BaseMusic paused={paused}>
      <div className="mx-auto w-full max-w-[720px] pb-[env(safe-area-inset-bottom)] sm:my-auto">
        {screen === "shop" ? (
          <UpgradeShop
            progress={progress}
            onChange={(upgrades) => {
              primeAudio();
              playBuy();
              setProgress((prev) => ({ ...prev, upgrades }));
            }}
            onBack={() => {
              playPick();
              setScreen("map");
            }}
          />
        ) : (
          <StageMap
            progress={progress}
            stage={stage}
            difficulty={difficulty}
            snapshot={saved}
            onStage={(next) => {
              primeAudio();
              playPick();
              setStage(next);
            }}
            onDifficulty={(next) => {
              primeAudio();
              playPick();
              setDifficulty(next);
            }}
            onStart={() => begin(stage, difficulty, null)}
            onResume={() => {
              const resumed = saved && STAGES.find(({ id }) => id === saved.stageId);
              if (resumed) begin(resumed, saved.difficulty, saved);
            }}
            onShop={() => {
              primeAudio();
              playPick();
              setScreen("shop");
            }}
          />
        )}
      </div>
    </BaseMusic>
  );
}

// 地図と強化の画面の土台。開いているあいだ、基地の曲を流す
function BaseMusic({ paused, children }: { paused: boolean; children: ReactNode }) {
  useBgm(BASE_SONG, 0, paused);
  return <div className="flex h-full w-full flex-col overflow-y-auto bg-[#1b1a18]">{children}</div>;
}
