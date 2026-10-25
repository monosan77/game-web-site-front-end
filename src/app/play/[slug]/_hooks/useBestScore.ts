import { useCallback, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { useMe } from "@/hooks/useMe";
import { getContent } from "@/services/contents";

export function myBestScoreQueryKey(slug: string) {
  return ["myBestScore", slug] as const;
}

// 未ログイン時のベストスコアはこのブラウザにだけ保存する
const LOCAL_BEST_KEY_PREFIX = "playhub:best-score:";
// 同じタブ内での保存を useSyncExternalStore に知らせるイベント（storage イベントは他のタブでしか発火しない）
const LOCAL_BEST_CHANGE_EVENT = "playhub:best-score-change";

function readLocalBest(slug: string): number {
  try {
    return Number(window.localStorage.getItem(`${LOCAL_BEST_KEY_PREFIX}${slug}`)) || 0;
  } catch {
    return 0;
  }
}

function writeLocalBest(slug: string, score: number) {
  try {
    window.localStorage.setItem(`${LOCAL_BEST_KEY_PREFIX}${slug}`, String(score));
  } catch {
    // プライベートブラウズなどで保存できない場合は、ベストスコアを残さないだけにする
  }
  window.dispatchEvent(new Event(LOCAL_BEST_CHANGE_EVENT));
}

function subscribeLocalBest(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(LOCAL_BEST_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(LOCAL_BEST_CHANGE_EVENT, onChange);
  };
}

// ベストスコア。ログイン時はサーバーの記録（コンテンツ詳細の myBestScore）、未ログイン時はこのブラウザの記録
export function useBestScore(slug: string) {
  const { data: me } = useMe();
  const isLoggedIn = Boolean(me);

  const { data: serverBest } = useQuery({
    queryKey: myBestScoreQueryKey(slug),
    queryFn: async () => (await getContent(slug)).myBestScore,
    enabled: isLoggedIn,
  });

  const localBest = useSyncExternalStore(
    subscribeLocalBest,
    () => readLocalBest(slug),
    () => 0,
  );

  // 未ログインで遊んだ回の記録を更新する（ログイン時はスコア登録で更新される）
  const recordGuestScore = useCallback(
    (score: number) => {
      if (score > readLocalBest(slug)) {
        writeLocalBest(slug, score);
      }
    },
    [slug],
  );

  return {
    best: isLoggedIn ? (serverBest ?? 0) : localBest,
    recordGuestScore,
  };
}
