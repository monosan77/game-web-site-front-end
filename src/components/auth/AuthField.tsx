"use client";

import { useId, useState } from "react";
import { Eye, EyeOff, Lock, type LucideIcon } from "lucide-react";
import { Input } from "@/components/ui/Input";

type AuthFieldProps = Omit<React.ComponentProps<"input">, "id"> & {
  label: string;
  icon: LucideIcon;
};

// ログインモーダルの入力欄（ラベル＋左アイコン付き）
export function AuthField({ label, icon: Icon, ...inputProps }: AuthFieldProps) {
  const id = useId();
  return (
    <div className="flex w-full flex-col gap-1.5">
      <label htmlFor={id} className="text-xs leading-4 font-semibold text-foreground">
        {label}
      </label>
      <div className="relative">
        <Icon
          size={14}
          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          id={id}
          className="h-[46px] rounded-[18px] border-border bg-muted pr-4 pl-10 md:text-sm"
          {...inputProps}
        />
      </div>
    </div>
  );
}

type PasswordFieldProps = Omit<React.ComponentProps<"input">, "id" | "type"> & {
  label: string;
};

// パスワード入力欄（表示/非表示の切替付き）
export function PasswordField({ label, ...inputProps }: PasswordFieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const ToggleIcon = visible ? EyeOff : Eye;

  return (
    <div className="flex w-full flex-col gap-1.5">
      <label htmlFor={id} className="text-xs leading-4 font-semibold text-foreground">
        {label}
      </label>
      <div className="relative">
        <Lock
          size={14}
          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          id={id}
          type={visible ? "text" : "password"}
          className="h-[46px] rounded-[18px] border-border bg-muted pr-11 pl-10 md:text-sm"
          {...inputProps}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? "パスワードを隠す" : "パスワードを表示"}
          aria-pressed={visible}
          className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <ToggleIcon size={16} />
        </button>
      </div>
    </div>
  );
}
