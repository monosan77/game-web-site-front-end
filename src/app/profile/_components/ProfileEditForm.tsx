"use client";

import { useId, useState } from "react";
import { SubmitButton, FormError } from "@/components/common/FormParts";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { NICKNAME_MAX_LENGTH } from "@/constants/auth";
import type { Profile } from "@/types/profile";
import { getFormErrorMessage } from "@/utils/apiError";
import { BIO_MAX_LENGTH } from "@/app/profile/_constants/profile";
import { useUpdateProfile } from "@/app/profile/_hooks/useProfile";

const FIELD_LABEL_CLASS = "text-xs leading-4 font-semibold text-foreground";
const FIELD_CLASS = "rounded-2xl border-border bg-muted px-3 md:text-sm";

type ProfileEditFormProps = {
  profile: Profile;
  onDone: () => void;
};

// プロフィールのインライン編集フォーム（ニックネーム・自己紹介）
export function ProfileEditForm({ profile, onDone }: ProfileEditFormProps) {
  const nicknameId = useId();
  const bioId = useId();
  const [bio, setBio] = useState(profile.bio ?? "");
  const updateMutation = useUpdateProfile();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    updateMutation.mutate(
      {
        nickname: String(formData.get("nickname")).trim(),
        bio: bio.trim() || null,
      },
      { onSuccess: onDone },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={nicknameId} className={FIELD_LABEL_CLASS}>
          ニックネーム
        </label>
        <Input
          id={nicknameId}
          name="nickname"
          defaultValue={profile.nickname}
          maxLength={NICKNAME_MAX_LENGTH}
          required
          // 空白のみは不可（back-end は @NotBlank）
          pattern=".*\S.*"
          title="ニックネームを入力してください"
          className={`h-10 ${FIELD_CLASS}`}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor={bioId} className={FIELD_LABEL_CLASS}>
            自己紹介
          </label>
          <span className="text-2xs text-muted-foreground">
            {bio.length}/{BIO_MAX_LENGTH}
          </span>
        </div>
        <textarea
          id={bioId}
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          maxLength={BIO_MAX_LENGTH}
          rows={4}
          placeholder="好きなゲームなどを書いてみよう"
          className={`w-full resize-none border py-2 text-sm leading-5 outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 ${FIELD_CLASS}`}
        />
      </div>

      {updateMutation.error && <FormError message={getFormErrorMessage(updateMutation.error)} />}

      <div className="flex flex-col gap-2">
        <SubmitButton pending={updateMutation.isPending}>保存</SubmitButton>
        <Button
          variant="outline"
          onClick={onDone}
          disabled={updateMutation.isPending}
          className="h-12 w-full bg-card font-normal"
        >
          キャンセル
        </Button>
      </div>
    </form>
  );
}
