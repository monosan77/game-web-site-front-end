import { PlayLink } from "@/app/abyss/_components/PlayAction";

// ページの終わりの「潜る」。PC の幅（lg 以上）でだけ出す（スマホでは一番上の「PC で遊べます」の案内だけにする）
export function EntryCta() {
  return (
    <div className="hidden justify-center px-4 pt-4 pb-16 sm:px-6 lg:flex">
      <div className="flex w-full max-w-[1232px] flex-wrap items-center justify-between gap-6 rounded-3xl border border-[#4a3214] bg-[#1a1206] px-10 py-9">
        <div>
          <p className="font-[family-name:var(--font-dotgothic)] text-[30px] text-[#ffd9a8]">
            準備ができたら、地下へ。
          </p>
          <p className="mt-1.5 text-sm text-[#c9a878]">倒れても、装備中の武器は手元に残る</p>
        </div>
        <PlayLink />
      </div>
    </div>
  );
}
