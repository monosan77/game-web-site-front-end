import type { Metadata } from "next";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { ROUTES } from "@/constants/routes";
import { pageMetadata } from "@/lib/seo";
import { dotGothic } from "@/components/abyss/font";
import { ABYSS_DESCRIPTION, ABYSS_TITLE } from "@/app/abyss/_constants/entry";
import { EntryCta } from "@/app/abyss/_components/EntryCta";
import { EntryGuide } from "@/app/abyss/_components/EntryGuide";
import { EntryHero } from "@/app/abyss/_components/EntryHero";
import { currentWeekLabel } from "@/app/abyss/_utils/week";

// 今週の深淵の期間を出すため、1時間ごとに作り直す（週は月曜0時に切り替わる）
export const revalidate = 3600;

// 公開する（contents の published を true にする）までは検索に載せない。公開するときに noindex を外す
export const metadata: Metadata = pageMetadata({
  title: ABYSS_TITLE,
  description: ABYSS_DESCRIPTION,
  path: ROUTES.abyss,
  noindex: true,
});

// 大きめの新作「深淵の墓標」の入口のページ。ショート動画・検索・ゲーム一覧から来た人が最初に見る。
// ゲームの画面（/abyss/play）は全画面だが、このページはサイトのヘッダー・フッターを出す。
// 決めたことは doc-repo/06-games/abyss/README.md の「ホームからの入口」
export default function AbyssEntryPage() {
  return (
    <div className={`${dotGothic.variable} flex w-full flex-col`}>
      <div className="mx-auto w-full max-w-[1280px] px-4 py-4 sm:px-6">
        <Breadcrumb items={[{ label: "ゲーム", href: ROUTES.contents("GAME") }, { label: ABYSS_TITLE }]} />
      </div>
      <div className="bg-[#0b0d14]">
        <EntryHero week={currentWeekLabel()} />
        <EntryGuide />
        <EntryCta />
      </div>
    </div>
  );
}
