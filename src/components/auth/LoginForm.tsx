"use client";

import { Mail } from "lucide-react";
import { AuthField, PasswordField } from "@/components/auth/AuthField";
import { SubmitButton, FormError } from "@/components/common/FormParts";
import { useLogin } from "@/hooks/useAuthMutations";
import { getFormErrorMessage } from "@/utils/apiError";
import { trackEvent } from "@/lib/analytics";

type LoginFormProps = {
  initialError?: string;
  onSuccess: () => void;
};

export function LoginForm({ initialError, onSuccess }: LoginFormProps) {
  const loginMutation = useLogin();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    loginMutation.mutate(
      {
        email: String(formData.get("email")),
        password: String(formData.get("password")),
      },
      {
        onSuccess: () => {
          trackEvent("login", { method: "email" });
          onSuccess();
        },
      },
    );
  }

  const error = loginMutation.error ? getFormErrorMessage(loginMutation.error) : initialError;

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-4">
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
        autoComplete="current-password"
        placeholder="パスワードを入力"
        required
      />
      {error && <FormError message={error} />}
      <SubmitButton pending={loginMutation.isPending}>ログイン</SubmitButton>
    </form>
  );
}
