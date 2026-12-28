"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Loader2, RotateCcw, Sparkles, Trophy } from "lucide-react";
import { GoogleLoginButton } from "@/components/auth/GoogleLoginButton";
import { Button, buttonVariants } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { cn } from "@/lib/utils";
import { NextGames } from "@/app/play/[slug]/_components/NextGames";
import { ShareResult } from "@/app/play/[slug]/_components/ShareResult";
import { GUEST_NAME_MAX_LENGTH, readGuestName } from "@/app/play/[slug]/_hooks/useSubmitGuestScore";
import type { NextGame } from "@/app/play/[slug]/_utils/nextGames";

// スコア登録の状況。guest は未ログインでまだ登録していない（名前を入れて登録するか選ぶ）。error は前回の登録に失敗したときの案内。
// unranked は0点でランキングに載らないとき
export type ScoreSubmission =
  | { status: "guest"; error: string | null }
  | { status: "unranked" }
  | { status: "pending" }
  | { status: "success"; rank: number }
  | { status: "error" };

type GameResultDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slug: string;
  title: string;
  score: number;
  isNewBest: boolean;
  isLoggedIn: boolean;
  submission: ScoreSubmission;
  nextGames: NextGame[];
  rankingHref: string;
  onPlayAgain: () => void;
  onRetrySubmit: () => void;
  onGuestSubmit: (nickname: string) => void;
  onEmailLogin: () => void;
};

function SubmissionStatus({ submission, onRetrySubmit }: Pick<GameResultDialogProps, "submission" | "onRetrySubmit">) {
  switch (submission.status) {
    case "pending":
      return (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 size={16} className="animate-spin" />
          ランキングに登録しています…
        </p>
      );
    case "success":
      return (
        <p className="flex items-center gap-2 text-base font-bold text-foreground">
          <Trophy size={18} className="text-amber-500" />
          現在 <span className="text-2xl text-primary tabular-nums">{submission.rank.toLocaleString()}</span> 位
        </p>
      );
    case "error":
      return (
        <div className="flex flex-col items-center gap-2">
          <Text tone="muted">スコアを保存できませんでした。</Text>
          <Button variant="outline" size="sm" onClick={onRetrySubmit}>
            もう一度保存する
          </Button>
        </div>
      );
    case "unranked":
      return <Text tone="muted">0点はランキングに登録されません</Text>;
    case "guest":
      return null;
  }
}

// 未ログインのとき、名前を入れてランキングに登録するか選ぶ。名前は前回入れたものを初期値にする
function GuestRankingForm({
  error,
  onSubmit,
  onDecline,
}: {
  error: string | null;
  onSubmit: (nickname: string) => void;
  onDecline: () => void;
}) {
  // リザルトはゲーム終了後にだけ描くため、ブラウザの保存をそのまま読める
  const [nickname, setNickname] = useState(readGuestName);
  const canSubmit = nickname.trim().length > 0;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (canSubmit) {
      onSubmit(nickname);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full flex-col gap-3 rounded-3xl border border-border bg-card p-4"
      aria-label="ランキングに登録"
    >
      <label htmlFor="guest-nickname" className="text-base font-bold text-foreground">
        ランキングに登録しますか？
      </label>
      <Input
        id="guest-nickname"
        value={nickname}
        onChange={(event) => setNickname(event.target.value)}
        maxLength={GUEST_NAME_MAX_LENGTH}
        placeholder={`名前（${GUEST_NAME_MAX_LENGTH}文字まで）`}
        autoComplete="nickname"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "guest-nickname-error" : undefined}
        className="h-11 text-center text-base"
      />
      {error && (
        <p id="guest-nickname-error" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={!canSubmit} className="h-11 w-full font-bold">
        <Trophy className="size-[18px]" />
        ランキングに登録する
      </Button>
      <button
        type="button"
        onClick={onDecline}
        className="text-sm text-muted-foreground hover:underline focus-visible:underline focus-visible:outline-none"
      >
        登録しない
      </button>
    </form>
  );
}

// 未ログインのときの、ログインの案内（ランキングはログインしなくても登録できるため、控えめに出す）
function LoginInvitation({ onEmailLogin }: Pick<GameResultDialogProps, "onEmailLogin">) {
  return (
    <div className="flex w-full flex-col items-center gap-3 border-t border-border pt-4">
      <Text variant="label" tone="muted" className="font-normal">
        ログインするとスコア保存・お気に入りも使えます
      </Text>
      <GoogleLoginButton label="Googleでログイン" />
      <button
        type="button"
        onClick={onEmailLogin}
        className="text-sm text-primary hover:underline focus-visible:underline focus-visible:outline-none"
      >
        メールアドレスでログイン（今回のスコアも保存されます）
      </button>
    </div>
  );
}

export function GameResultDialog({
  open,
  onOpenChange,
  slug,
  title,
  score,
  isNewBest,
  isLoggedIn,
  submission,
  nextGames,
  rankingHref,
  onPlayAgain,
  onRetrySubmit,
  onGuestSubmit,
  onEmailLogin,
}: GameResultDialogProps) {
  // 「登録しない」を選んだか（リザルトはゲームごとに作り直すため、次のゲームではまた聞く）
  const [declined, setDeclined] = useState(false);
  const showGuestForm = submission.status === "guest" && !declined;
  const popupRef = useRef<HTMLDivElement>(null);
  // ゲームが終わって開くと、ふつうは名前の入力欄に移る（すぐ打てる）。
  // タッチの端末では画面のキーボードが急に開くため、ダイアログそのものに移す
  const initialFocus = () => (window.matchMedia("(pointer: coarse)").matches ? popupRef.current : true);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent ref={popupRef} initialFocus={initialFocus} className="max-w-[420px] px-6 py-6 sm:px-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex flex-col items-center gap-1.5">
            <DialogTitle className="text-2xl font-bold text-foreground">ゲームオーバー</DialogTitle>
            <DialogDescription className="sr-only">今回のスコアは {score} 点です。</DialogDescription>
            <Text variant="label" tone="muted">
              今回のスコア
            </Text>
            <span className="text-5xl font-extrabold tabular-nums text-foreground">{score.toLocaleString()}</span>
            {isNewBest && (
              <span className="flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700">
                <Sparkles size={14} />
                ベストスコア更新！
              </span>
            )}
          </div>

          {submission.status === "guest" ? (
            showGuestForm && (
              <GuestRankingForm error={submission.error} onSubmit={onGuestSubmit} onDecline={() => setDeclined(true)} />
            )
          ) : (
            <SubmissionStatus submission={submission} onRetrySubmit={onRetrySubmit} />
          )}

          {/* 名前の入力中は「ランキングに登録する」を目立たせ、画面に収まるよう2つを横に並べて控えめにする */}
          <div className={cn("grid w-full gap-3", showGuestForm ? "grid-cols-2" : "grid-cols-1")}>
            <Button
              size="lg"
              variant={showGuestForm ? "outline" : "default"}
              onClick={onPlayAgain}
              className={cn("w-full font-bold", showGuestForm ? "h-11 px-2" : "h-12 shadow-lg")}
            >
              <RotateCcw className="size-[18px]" />
              もう一度遊ぶ
            </Button>
            {/* プレイ画面を履歴に残さないよう、詳細画面で置き換える */}
            <Link
              href={rankingHref}
              replace
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "w-full font-bold",
                showGuestForm ? "h-11 px-2" : "h-12",
              )}
            >
              <Trophy className="size-[18px]" />
              {showGuestForm ? "ランキング" : "ランキングを見る"}
            </Link>
          </div>

          {score > 0 && <ShareResult slug={slug} title={title} score={score} />}

          {nextGames.length > 0 && <NextGames slug={slug} games={nextGames} />}

          {!isLoggedIn && <LoginInvitation onEmailLogin={onEmailLogin} />}
        </div>
      </DialogContent>
    </Dialog>
  );
}
