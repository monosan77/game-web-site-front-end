"use client";

import { Mail, User } from "lucide-react";
import { AuthField, PasswordField } from "@/components/auth/AuthField";
import { SubmitButton, FormError } from "@/components/common/FormParts";
import { useRegister } from "@/hooks/useAuthMutations";
import { NICKNAME_MAX_LENGTH, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/constants/auth";
import { getFormErrorMessage } from "@/utils/apiError";
import { trackEvent } from "@/lib/analytics";

type RegisterFormProps = {
  onSuccess: () => void;
};

export function RegisterForm({ onSuccess }: RegisterFormProps) {
  const registerMutation = useRegister();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    registerMutation.mutate(
      {
        nickname: String(formData.get("nickname")).trim(),
        email: String(formData.get("email")),
        password: String(formData.get("password")),
      },
      {
        onSuccess: () => {
          trackEvent("sign_up", { method: "email" });
          onSuccess();
        },
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-4">
      <AuthField
        label="ニックネーム"
        icon={User}
        name="nickname"
        autoComplete="nickname"
        placeholder="ランキングに表示される名前"
        maxLength={NICKNAME_MAX_LENGTH}
        required
      />
      <AuthField
        label="メールアドレス"
        icon={Mail}
        name="email"
        type="email"
        autoComplete="email"
        placeholder="example@email.com"
        required
      />
      <PasswordField
        label="パスワード"
        name="password"
        autoComplete="new-password"
        placeholder={`${PASSWORD_MIN_LENGTH}文字以上で入力`}
        minLength={PASSWORD_MIN_LENGTH}
        maxLength={PASSWORD_MAX_LENGTH}
        required
      />
      {registerMutation.error && <FormError message={getFormErrorMessage(registerMutation.error)} />}
      <SubmitButton pending={registerMutation.isPending}>登録する</SubmitButton>
    </form>
  );
}
