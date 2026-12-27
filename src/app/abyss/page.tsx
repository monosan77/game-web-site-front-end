import type { Metadata } from "next";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { JsonLd } from "@/components/common/JsonLd";
import { ROUTES } from "@/constants/routes";
import { pageMetadata } from "@/lib/seo";
import { dotGothic } from "@/components/abyss/font";
import { ABYSS_SEO_DESCRIPTION, ABYSS_SEO_TITLE, ABYSS_TITLE } from "@/app/abyss/_constants/entry";
import { EntryCta } from "@/app/abyss/_components/EntryCta";
import { EntryGuide } from "@/app/abyss/_components/EntryGuide";
import { EntryHero } from "@/app/abyss/_components/EntryHero";
import { ABYSS_BREADCRUMB_JSON_LD, ABYSS_JSON_LD } from "@/app/abyss/_utils/structuredData";
import { currentWeekLabel } from "@/app/abyss/_utils/week";

// 今週の深淵の期間を出すため、1時間ごとに作り直す（週は月曜0時に切り替わる）
export const revalidate = 3600;

// 検索から来てもらう入口のページ（2026-12-20 に公開した）
export const metadata: Metadata = pageMetadata({
  title: ABYSS_SEO_TITLE,
  description: ABYSS_SEO_DESCRIPTION,
  path: ROUTES.abyss,
});

// 大きめの新作「深淵の墓標」の入口のページ。ショート動画・検索・ゲーム一覧から来た人が最初に見る。
// ゲームの画面（/abyss/play）は全画面だが、このページはサイトのヘッダー・フッターを出す。
// 決めたことは doc-repo/06-games/abyss/README.md の「ホームからの入口」
export default function AbyssEntryPage() {
  return (
    <div className={`${dotGothic.variable} flex w-full flex-col`}>
      <JsonLd data={ABYSS_JSON_LD} />
      <JsonLd data={ABYSS_BREADCRUMB_JSON_LD} />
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
