"use client";

import Link from "next/link";
import { Check, Loader2, RotateCcw, Sparkles, Trophy } from "lucide-react";
import { GoogleLoginButton } from "@/components/auth/GoogleLoginButton";
import { Button, buttonVariants } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/Dialog";
import { Text } from "@/components/ui/Text";
import { cn } from "@/lib/utils";

// スコア登録の状況。guest は未ログイン（登録しない）
export type ScoreSubmission =
  { status: "guest" } | { status: "pending" } | { status: "success"; rank: number } | { status: "error" };

type GameResultDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  score: number;
  isNewBest: boolean;
  submission: ScoreSubmission;
  rankingHref: string;
  onPlayAgain: () => void;
  onRetrySubmit: () => void;
  onEmailLogin: () => void;
};

const LOGIN_BENEFITS = ["ランキングへ参加", "スコア保存", "お気に入り登録"];

function SubmissionStatus({ submission, onRetrySubmit }: Pick<GameResultDialogProps, "submission" | "onRetrySubmit">) {
  switch (submission.status) {
    case "pending":
      return (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 size={16} className="animate-spin" />
          スコアを保存しています…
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
    case "guest":
      return null;
  }
}

export function GameResultDialog({
  open,
  onOpenChange,
  score,
  isNewBest,
  submission,
  rankingHref,
  onPlayAgain,
  onRetrySubmit,
  onEmailLogin,
}: GameResultDialogProps) {
  const isGuest = submission.status === "guest";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[420px] px-6 py-8 sm:px-8">
        <div className="flex flex-col items-center gap-6 text-center">
          <div className="flex flex-col items-center gap-2">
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

          {isGuest ? (
            <div className="flex w-full flex-col gap-4 rounded-3xl border border-border bg-card p-5">
              <div className="flex flex-col items-center gap-2">
                <Text className="font-bold">ログインすると</Text>
                <ul className="flex flex-col gap-1">
                  {LOGIN_BENEFITS.map((benefit) => (
                    <li key={benefit} className="flex items-center gap-2 text-sm text-foreground">
                      <Check size={16} className="text-primary" />
                      {benefit}
                    </li>
                  ))}
                </ul>
                <Text tone="muted">が利用できます。</Text>
              </div>
              <GoogleLoginButton label="Googleでログイン" />
              <button
                type="button"
                onClick={onEmailLogin}
                className="text-sm text-primary hover:underline focus-visible:underline focus-visible:outline-none"
              >
                メールアドレスでログイン（今回のスコアも保存されます）
              </button>
            </div>
          ) : (
            <SubmissionStatus submission={submission} onRetrySubmit={onRetrySubmit} />
          )}

          <div className="flex w-full flex-col gap-3">
            <Button size="lg" onClick={onPlayAgain} className="h-12 w-full font-bold shadow-lg">
              <RotateCcw className="size-[18px]" />
              もう一度遊ぶ
            </Button>
            {isGuest ? (
              <Button
                variant="ghost"
                size="lg"
                onClick={() => onOpenChange(false)}
                className="w-full text-muted-foreground"
              >
                今回はスキップ
              </Button>
            ) : (
              // プレイ画面を履歴に残さないよう、詳細画面で置き換える
              <Link
                href={rankingHref}
                replace
                className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-12 w-full font-bold")}
              >
                <Trophy className="size-[18px]" />
                ランキングを見る
              </Link>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
