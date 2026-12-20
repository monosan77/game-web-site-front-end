import Link from "next/link";
import { Monitor } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { CopyUrlButton } from "@/app/abyss/_components/CopyUrlButton";

// 「潜る」ボタン。キーボードで遊ぶゲームなので、PC の幅（lg 以上）でだけ出し、
// それより狭い幅では「PC で遊べます」の案内と URL のコピーを出す。
// 出し分けは CSS で行う（サーバーで作る HTML と画面がずれないように）
export function PlayAction({ note, className }: { note?: string; className?: string }) {
  return (
    <div className={className}>
      <div className="hidden flex-wrap items-center gap-x-4 gap-y-2 lg:flex">
        <PlayLink />
        {note && <span className="text-sm text-[#a8b1c4]">{note}</span>}
      </div>
      <PcOnlyNotice className="lg:hidden" />
    </div>
  );
}

// ゲームの画面（全画面）を開く「潜る」
export function PlayLink() {
  return (
    <Link
      href={ROUTES.abyssPlay}
      className="inline-flex h-[54px] items-center rounded-2xl bg-[#ffb35c] px-9 text-[17px] font-extrabold text-[#1a1206] transition-colors hover:bg-[#ffc27a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8ec5ff]"
    >
      潜る
    </Link>
  );
}

function PcOnlyNotice({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-2xl border border-[#343a52] bg-[#161925] p-5", className)}>
      <div className="flex items-center gap-3">
        <Monitor size={24} className="text-[#8ec5ff]" aria-hidden="true" />
        <p className="text-[17px] font-extrabold text-[#f5efe4]">PC で遊べます</p>
      </div>
      <p className="mt-2 text-[15px] leading-relaxed text-[#a8b1c4]">
        キーボードで操作するゲームです。このページの URL を保存して、PC のブラウザで開いてください。
      </p>
      <CopyUrlButton className="mt-4" />
    </div>
  );
}
