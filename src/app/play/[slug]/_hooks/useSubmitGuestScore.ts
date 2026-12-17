import { useMutation, useQueryClient } from "@tanstack/react-query";
import { submitGuestScore } from "@/services/ranking";

// ランキングのクエリ（app/contents/[slug]/_utils/rankingQuery.ts の queryKey と同じ値）
const rankingQueryKey = (slug: string) => ["ranking", slug] as const;

// ゲストの ID と、前回入れた名前はこのブラウザに保存する（doc-repo/03-api/api-design.md「ゲストのスコア登録」）
const GUEST_ID_KEY = "playhub:guest-id";
const GUEST_NAME_KEY = "playhub:guest-name";

export const GUEST_NAME_MAX_LENGTH = 20;

// 前回入れた名前（なければ空）。リザルトを開いたとき（ブラウザの中）だけ呼ぶ
export function readGuestName(): string {
  try {
    return window.localStorage.getItem(GUEST_NAME_KEY) ?? "";
  } catch {
    return "";
  }
}

// ゲストの ID。なければ作って保存する。保存できない環境では毎回別の ID になる（別の人として並ぶ）
function getOrCreateGuestId(): string {
  try {
    const saved = window.localStorage.getItem(GUEST_ID_KEY);
    if (saved) {
      return saved;
    }
    const created = crypto.randomUUID();
    window.localStorage.setItem(GUEST_ID_KEY, created);
    return created;
  } catch {
    return crypto.randomUUID();
  }
}

function saveGuestName(nickname: string) {
  try {
    window.localStorage.setItem(GUEST_NAME_KEY, nickname);
  } catch {
    // 保存できなくても登録は続ける
  }
}

type Variables = { score: number; nickname: string };

// ログインせずに名前を入れてランキングに登録する
export function useSubmitGuestScore(slug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ score, nickname }: Variables) => {
      const trimmed = nickname.trim();
      saveGuestName(trimmed);
      return submitGuestScore(slug, { score, guestId: getOrCreateGuestId(), nickname: trimmed });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: rankingQueryKey(slug) });
    },
  });
}
