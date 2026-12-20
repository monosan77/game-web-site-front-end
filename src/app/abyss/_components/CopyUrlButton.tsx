"use client";

import { useEffect, useState } from "react";
import { Check, Link as LinkIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// 「コピーしました」を出しておく時間
const COPIED_MS = 2000;

// このページの URL をコピーするボタン（スマホで開いた人が、あとで PC で開けるように）
export function CopyUrlButton({ className }: { className?: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), COPIED_MS);
    return () => window.clearTimeout(id);
  }, [copied]);

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          setCopied(true);
        } catch {
          // コピーできない環境では何もしない（アドレスバーから URL をコピーしてもらう）
        }
      }}
      className={cn(
        "flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#ffb35c] text-base font-bold text-[#1a1206] transition-colors hover:bg-[#ffc27a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8ec5ff]",
        className,
      )}
    >
      {copied ? <Check size={18} /> : <LinkIcon size={18} />}
      <span aria-live="polite">{copied ? "URL をコピーしました" : "このページの URL をコピー"}</span>
    </button>
  );
}
