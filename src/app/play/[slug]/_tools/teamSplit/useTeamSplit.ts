import { useCallback, useEffect, useRef, useState } from "react";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import { useStoredState } from "@/app/play/[slug]/_hooks/useStoredState";
import {
  MAX_MEMBERS,
  MIN_MEMBERS,
  REVEAL_MAX_INTERVAL_MS,
  REVEAL_TOTAL_MS,
  STORAGE_KEY,
  TEAM_COUNT_RANGE,
} from "@/app/play/[slug]/_tools/teamSplit/constants";
import { splitTeams, teamCountFor, type SplitMode } from "@/app/play/[slug]/_tools/teamSplit/logic";
import { playDeal, playDone } from "@/app/play/[slug]/_tools/teamSplit/sounds";

type TeamSplitSettings = {
  // 入力欄の並び（空の欄も含む。空の欄は分けるときに使わない）
  members: string[];
  mode: SplitMode;
  teamCount: number;
  teamSize: number;
  // 各チームの1人目をリーダーにする
  leader: boolean;
};

const DEFAULT_SETTINGS: TeamSplitSettings = {
  members: [""],
  mode: "teams",
  teamCount: TEAM_COUNT_RANGE.min,
  teamSize: 3,
  leader: false,
};

export function useTeamSplit() {
  const [settings, setSettings] = useStoredState<TeamSplitSettings>(STORAGE_KEY, DEFAULT_SETTINGS);
  // 分けた結果（保存しない）と、何人目まで配ったか。resultCount は分けた回数（演出をやり直すため）
  const [teams, setTeams] = useState<string[][] | null>(null);
  const [revealed, setRevealed] = useState(0);
  const [resultCount, setResultCount] = useState(0);
  const timerRef = useRef<number | null>(null);

  const filled = settings.members.map((m) => m.trim()).filter((m) => m.length > 0);
  const count = teamCountFor(
    filled.length,
    settings.mode,
    settings.mode === "teams" ? settings.teamCount : settings.teamSize,
  );
  const total = teams?.reduce((sum, team) => sum + team.length, 0) ?? 0;
  const dealing = teams !== null && revealed < total;

  const stopDealing = useCallback(() => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
  }, []);
  useEffect(() => stopDealing, [stopDealing]);

  const split = useCallback(() => {
    if (filled.length < MIN_MEMBERS) return;
    primeAudio();
    stopDealing();
    const next = splitTeams(filled, count);
    setTeams(next);
    setRevealed(0);
    setResultCount((n) => n + 1);
    // 1人ずつ配る。人数が多いときは間隔を縮めて、全体が REVEAL_TOTAL_MS に収まるようにする
    const interval = Math.min(REVEAL_MAX_INTERVAL_MS, REVEAL_TOTAL_MS / filled.length);
    let dealt = 0;
    timerRef.current = window.setInterval(() => {
      dealt++;
      setRevealed(dealt);
      playDeal(dealt);
      if (dealt >= filled.length) {
        stopDealing();
        playDone();
      }
    }, interval);
  }, [filled, count, stopDealing]);

  // 配っている途中で、すぐ全部見せる
  const revealAll = useCallback(() => {
    if (!dealing) return;
    stopDealing();
    setRevealed(total);
    playDone();
  }, [dealing, total, stopDealing]);

  const update = useCallback(
    (patch: Partial<TeamSplitSettings>) => setSettings((current) => ({ ...current, ...patch })),
    [setSettings],
  );

  const updateMember = useCallback(
    (index: number, name: string) =>
      setSettings((current) => ({ ...current, members: current.members.map((m, i) => (i === index ? name : m)) })),
    [setSettings],
  );

  // 番号 at の位置に欄を足す（上限を超える分は足さない）。足した数を返す
  const insertMembers = useCallback(
    (at: number, names: string[]) => {
      const added = Math.min(names.length, MAX_MEMBERS - settings.members.length);
      if (added <= 0) return 0;
      setSettings((current) => ({
        ...current,
        members: [...current.members.slice(0, at), ...names.slice(0, added), ...current.members.slice(at)],
      }));
      return added;
    },
    [settings.members.length, setSettings],
  );

  // 欄を消す。最後の1つは消さずに空にする
  const removeMember = useCallback(
    (index: number) =>
      setSettings((current) => ({
        ...current,
        members: current.members.length <= 1 ? [""] : current.members.filter((_, i) => i !== index),
      })),
    [setSettings],
  );

  const clearMembers = useCallback(() => {
    setSettings((current) => ({ ...current, members: [""] }));
    stopDealing();
    setTeams(null);
  }, [setSettings, stopDealing, setTeams]);

  return {
    settings,
    filledCount: filled.length,
    count,
    teams,
    revealed,
    resultCount,
    dealing,
    split,
    revealAll,
    update,
    updateMember,
    insertMembers,
    removeMember,
    clearMembers,
  };
}
