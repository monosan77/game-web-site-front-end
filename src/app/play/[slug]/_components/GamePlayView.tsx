"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ROUTES } from "@/constants/routes";
import { useBestScore } from "@/hooks/useBestScore";
import { useLoginModal } from "@/hooks/useLoginModal";
import { useMe } from "@/hooks/useMe";
import { Text } from "@/components/ui/Text";
import { cn } from "@/lib/utils";
import { GameResultDialog, type ScoreSubmission } from "@/app/play/[slug]/_components/GameResultDialog";
import { GameUnavailable } from "@/app/play/[slug]/_components/GameUnavailable";
import { PauseOverlay } from "@/app/play/[slug]/_components/PauseOverlay";
import { PlayHeader } from "@/app/play/[slug]/_components/PlayHeader";
import { ScoreBoard } from "@/app/play/[slug]/_components/ScoreBoard";
import { findGame } from "@/app/play/[slug]/_games/registry";
import type { GameDefinition } from "@/app/play/[slug]/_games/types";
import { DEFAULT_PAUSE_KEYS, usePause } from "@/app/play/[slug]/_hooks/usePause";
import { useRecordPlay } from "@/app/play/[slug]/_hooks/useRecordPlay";
import { useSubmitGuestScore } from "@/app/play/[slug]/_hooks/useSubmitGuestScore";
import { useSubmitScore } from "@/app/play/[slug]/_hooks/useSubmitScore";
import { compareWithBest, type BestComparison } from "@/app/play/[slug]/_utils/compareWithBest";
import { pickNextGames, type NextGame } from "@/app/play/[slug]/_utils/nextGames";
import { ApiError } from "@/lib/api-client";
import { trackEvent } from "@/lib/analytics";

type GamePlayViewProps = {
  slug: string;
  title: string;
  // リザルトの「次に遊ぶゲーム」の候補
  nextGameCandidates: NextGame[];
};

// 盤面の最大幅。wide はヘッダー・スコア・操作説明（約17rem）を除いた画面の高さにも収める。
// full は横に長い盤面向けで、高さに収めるのはゲーム側で行う（二角取り）
const BOARD_SIZES: Record<GameDefinition["size"], string> = {
  compact: "max-w-[480px]",
  wide: "max-w-[min(720px,max(360px,calc(100dvh_-_17rem)))]",
  full: "max-w-[1080px]",
  screen: "",
};

// ゲストの登録に失敗したときの案内
function guestSubmitErrorMessage(error: Error | null): string | null {
  if (!error) {
    return null;
  }
  if (error instanceof ApiError && error.status === 429) {
    return "登録が続いたため、少し時間をおいてからお試しください。";
  }
  // 使えない名前など。back-end の案内をそのまま出す
  if (error instanceof ApiError && error.status === 400) {
    return error.message;
  }
  return "登録できませんでした。もう一度お試しください。";
}

function toRankedSubmission(rank: number | null): ScoreSubmission {
  return rank === null ? { status: "unranked" } : { status: "success", rank };
}

type GameResult = {
  score: number;
  // 自己ベストとの比較（比べられないときは null）
  comparison: BestComparison | null;
  nextGames: NextGame[];
};

// プレイ画面の外枠（ヘッダー・スコア表示・リザルト・スコア登録）。ゲーム本体は slug で _games/registry.ts から選ぶ
export function GamePlayView({ slug, title, nextGameCandidates }: GamePlayViewProps) {
  const game = findGame(slug);
  const { data: me } = useMe();
  const { state: loginModal, open: openLoginModal } = useLoginModal();
  const { best, recordGuestScore } = useBestScore(slug);
  const submitScore = useSubmitScore(slug);
  const { mutate: submit, isIdle: isSubmitIdle } = submitScore;
  const submitGuestScore = useSubmitGuestScore(slug);

  // リスタートのたびに増やし、ゲーム本体を作り直す
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const [gain, setGain] = useState<{ value: number; key: number } | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const [resultOpen, setResultOpen] = useState(false);
  // ランキングに入るプレイか（ゲームの中でランキングのないモードを選ぶと false）
  const [ranked, setRanked] = useState(true);
  // 一時停止はゲーム中（終了前）だけ
  // 準備中（registry に登録のない）ゲームは数えない
  useRecordPlay(slug, "GAME", Boolean(game));
  const pauseKeys = game?.pauseKeys ?? DEFAULT_PAUSE_KEYS;
  const pause = usePause(Boolean(game?.pausable) && result === null, pauseKeys.keys);

  const handleScoreChange = useCallback((next: number) => {
    const value = next - scoreRef.current;
    scoreRef.current = next;
    setScore(next);
    if (value > 0) {
      setGain((prev) => ({ value, key: (prev?.key ?? 0) + 1 }));
    }
  }, []);

  const isLoggedIn = Boolean(me);

  const handleGameOver = useCallback(
    (finalScore: number) => {
      setResult({
        score: finalScore,
        comparison: compareWithBest(finalScore, best),
        nextGames: pickNextGames(nextGameCandidates),
      });
      setResultOpen(true);
      if (!isLoggedIn) {
        recordGuestScore(finalScore);
      }
      trackEvent("game_over", { content_slug: slug, score: finalScore, logged_in: isLoggedIn });
    },
    [best, isLoggedIn, nextGameCandidates, recordGuestScore, slug],
  );

  // ログイン済みならゲーム終了時に登録する。リザルトからメールアドレスでログインした場合も、ログインした時点で登録する
  useEffect(() => {
    if (result && me && isSubmitIdle) {
      submit(result.score);
    }
  }, [result, me, isSubmitIdle, submit]);

  function handleRestart() {
    setRound((prev) => prev + 1);
    scoreRef.current = 0;
    setScore(0);
    setGain(null);
    setResult(null);
    setResultOpen(false);
    setRanked(true);
    submitScore.reset();
    submitGuestScore.reset();
    pause.reset();
  }

  function handleGuestSubmit(nickname: string) {
    if (!result) {
      return;
    }
    submitGuestScore.mutate(
      { score: result.score, nickname },
      { onSuccess: () => trackEvent("guest_score_submit", { content_slug: slug, score: result.score }) },
    );
  }

  // 0点はランキングに載せない（ログイン中は遊んだ記録のために送るが、スコアは保存されない）
  const submission: ScoreSubmission =
    result?.score === 0
      ? me && submitScore.isError
        ? { status: "error" }
        : { status: "unranked" }
      : !me
        ? submitGuestScore.isSuccess
          ? toRankedSubmission(submitGuestScore.data.rank)
          : submitGuestScore.isPending
            ? { status: "pending" }
            : { status: "guest", error: guestSubmitErrorMessage(submitGuestScore.error) }
        : submitScore.isSuccess
          ? toRankedSubmission(submitScore.data.rank)
          : submitScore.isError
            ? { status: "error" }
            : { status: "pending" };

  const GameComponent = game?.component;
  // 画面いっぱいに使うゲーム（余白・スコア欄・操作説明を出さない）
  const fillsScreen = game?.size === "screen";

  return (
    <div className={cn("flex min-h-dvh flex-col bg-background", fillsScreen && "h-dvh overflow-hidden")} data-play-view>
      <PlayHeader
        slug={slug}
        title={title}
        onRestart={game ? handleRestart : undefined}
        pause={game?.pausable ? { paused: pause.paused, disabled: result !== null, onToggle: pause.toggle } : undefined}
        sound={game?.sound}
      />

      {GameComponent ? (
        <div
          className={cn(
            "mx-auto flex w-full flex-1 flex-col items-center",
            fillsScreen ? "min-h-0" : "gap-5 px-4 py-6 sm:py-10 short:gap-3 short:py-3",
            BOARD_SIZES[game.size],
          )}
        >
          {ranked && !fillsScreen && <ScoreBoard score={score} best={best ?? 0} gain={gain} />}
          {/* E2E テストでゲーム本体の場所を見つけるための目印 */}
          <div className={cn("peer relative w-full", fillsScreen && "min-h-0 flex-1")} data-testid="game-body">
            <GameComponent
              key={round}
              onScoreChange={handleScoreChange}
              onGameOver={handleGameOver}
              paused={pause.paused}
              onRankedChange={setRanked}
            />
            {pause.paused && (
              <PauseOverlay
                onResume={pause.toggle}
                keyLabel={pauseKeys.label}
                square={fillsScreen}
                music={game.music}
              />
            )}
          </div>
          {/* 本体はあとから読み込まれる。先に出すと、本体が出たときに下へ押されて画面がずれるため、本体が出るまで隠す
              （読み込み中の本体の場所には、React が置く template だけがある。盤面の大きさを測るゲームは data-measuring で知らせる） */}
          {!fillsScreen && (
            <Text
              variant="label"
              tone="muted"
              className="font-normal peer-[:not(:has(>:not(template)))]:hidden peer-has-data-measuring:hidden"
            >
              <span className="hidden pointer-fine:inline">{game.controls.pointer}</span>
              <span className="pointer-fine:hidden">{game.controls.touch}</span>
            </Text>
          )}
        </div>
      ) : (
        <GameUnavailable slug={slug} />
      )}

      {result && (
        <GameResultDialog
          // ログインモーダルを開いている間は重ならないよう閉じておき、閉じたら戻す
          open={resultOpen && !loginModal.open}
          onOpenChange={setResultOpen}
          slug={slug}
          title={title}
          score={result.score}
          comparison={result.comparison}
          isLoggedIn={isLoggedIn}
          submission={submission}
          nextGames={result.nextGames}
          rankingHref={ROUTES.ranking(slug)}
          onPlayAgain={handleRestart}
          onRetrySubmit={() => submit(result.score)}
          onGuestSubmit={handleGuestSubmit}
          onEmailLogin={() => openLoginModal()}
        />
      )}
    </div>
  );
}
