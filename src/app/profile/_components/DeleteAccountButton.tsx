"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FormError } from "@/components/common/FormParts";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/Dialog";
import { Text } from "@/components/ui/Text";
import { ROUTES } from "@/constants/routes";
import { useDeleteAccount } from "@/hooks/useAuthMutations";
import { getFormErrorMessage } from "@/utils/apiError";

// 消えるもの（back-end の DELETE /me。doc-repo/03-api/api-design.md「退会（アカウントの削除）」）
const DELETED_ITEMS = [
  "アカウント（ニックネーム・アイコン・自己紹介）",
  "ゲームのスコア（ランキングからも消えます）",
  "お気に入り",
  "遊んだゲームの記録",
];

// 退会。押すと確認の画面を出し、消えるものを説明したうえで、もう一度押すと削除する。削除したあとはホームへ移る
export function DeleteAccountButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const deleteMutation = useDeleteAccount();

  // 成功すると「ログインしていない」状態になり、この部品はプロフィールの画面から消える。
  // mutate に渡した onSuccess は部品が消えると呼ばれないため、mutateAsync で終わるのを待ってからホームへ移る
  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync();
    } catch {
      // エラーは deleteMutation.error で表示する
      return;
    }
    router.push(ROUTES.home);
  }

  function handleOpenChange(next: boolean) {
    // 削除中は閉じない
    if (deleteMutation.isPending) {
      return;
    }
    setOpen(next);
    if (!next) {
      deleteMutation.reset();
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="self-center text-xs text-muted-foreground underline-offset-4 hover:text-red-600 hover:underline"
      >
        退会する
      </button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-[440px] px-6 py-8 sm:px-8">
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <DialogTitle className="text-xl font-bold text-foreground">退会しますか？</DialogTitle>
              <DialogDescription className="text-sm leading-6 text-muted-foreground">
                退会すると、次のものがすべて削除され、元に戻せません。
              </DialogDescription>
            </div>

            <ul className="flex list-disc flex-col gap-1 rounded-2xl bg-muted px-8 py-4 text-sm">
              {DELETED_ITEMS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>

            <Text as="p" variant="label" tone="muted" className="font-normal">
              同じメールアドレスで、もう一度登録することはできます（削除したデータは戻りません）。
            </Text>

            {deleteMutation.error && <FormError message={getFormErrorMessage(deleteMutation.error)} />}

            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                variant="outline"
                size="lg"
                disabled={deleteMutation.isPending}
                onClick={() => handleOpenChange(false)}
                className="w-full font-bold sm:flex-1"
              >
                やめる
              </Button>
              <Button
                size="lg"
                disabled={deleteMutation.isPending}
                onClick={handleDelete}
                className="w-full bg-red-600 font-bold text-white hover:bg-red-700 sm:flex-1"
              >
                {deleteMutation.isPending ? "削除しています…" : "退会する"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
