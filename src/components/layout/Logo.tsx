import Link from "next/link";
import { Gamepad2 } from "lucide-react";

// ロゴの見た目のみ（リンクなし）。ログインモーダルなどリンクにしない場所で使う
export function LogoMark() {
  return (
    <span className="flex shrink-0 items-center gap-2.5">
      <span
        className="flex size-9 shrink-0 items-center justify-center rounded-2xl shadow-[0_4px_3px_rgba(0,0,0,0.1),0_2px_2px_rgba(0,0,0,0.1)]"
        style={{
          backgroundImage:
            "linear-gradient(135deg, rgb(43, 127, 255) 0%, rgb(79, 57, 246) 100%)",
        }}
      >
        <Gamepad2 size={18} className="text-white" />
      </span>
      <span className="text-lg font-bold tracking-[-0.45px] text-foreground">
        PlayHub
      </span>
    </span>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex shrink-0">
      <LogoMark />
    </Link>
  );
}
