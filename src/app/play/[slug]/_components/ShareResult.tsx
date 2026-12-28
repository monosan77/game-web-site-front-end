import { useEffect, useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/Button";
import { trackEvent } from "@/lib/analytics";
import { shareContent, xPostUrl } from "@/app/play/[slug]/_utils/shareResult";

const COPIED_MS = 2000;

type ShareResultProps = {
  slug: string;
  title: string;
  score: number;
};

// スマホなど、端末の共有の画面（LINE・X など）を開ける端末か。PC の共有の画面は使いにくいため、X とコピーのボタンにする。
// リザルトはゲーム終了後にだけ描くため、描くときにブラウザの機能を調べられる
function canUseNativeShare(): boolean {
  return typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches;
}

// リザルトの共有ボタン
export function ShareResult({ slug, title, score }: ShareResultProps) {
  const [native] = useState(canUseNativeShare);
  const [copied, setCopied] = useState(false);
  const content = shareContent(slug, title, score);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), COPIED_MS);
    return () => window.clearTimeout(id);
  }, [copied]);

  const track = (method: "native" | "x" | "copy") => trackEvent("share_result", { content_slug: slug, method });

  async function handleNativeShare() {
    try {
      await navigator.share(content);
      track("native");
    } catch {
      // 共有をやめたとき。何もしない
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(`${content.text}\n${content.url}`);
      setCopied(true);
      track("copy");
    } catch {
      // コピーできない環境では何もしない
    }
  }

  if (native) {
    return (
      <Button variant="secondary" size="lg" onClick={handleNativeShare} className="h-10 w-full font-bold">
        <Share2 />
        結果をシェア
      </Button>
    );
  }

  return (
    <div role="group" aria-label="結果をシェア" className="grid w-full grid-cols-2 gap-3">
      <a
        href={xPostUrl(content)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track("x")}
        className={buttonVariants({ variant: "secondary", size: "lg", className: "px-2" })}
      >
        <Share2 />X でシェア
      </a>
      <Button variant="secondary" size="lg" onClick={handleCopy} className="px-2">
        {copied ? <Check className="text-emerald-600" /> : <Copy />}
        <span aria-live="polite">{copied ? "コピーしました" : "結果をコピー"}</span>
      </Button>
    </div>
  );
}
