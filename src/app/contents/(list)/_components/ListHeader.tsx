"use client";

import type { ReactNode } from "react";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { Text } from "@/components/ui/Text";
import { ActiveCategory } from "@/app/contents/(list)/_components/ActiveCategory";
import { ContentSearchForm } from "@/app/contents/(list)/_components/ContentSearchForm";
import { useListNavigation } from "@/app/contents/(list)/_components/ListNavigation";
import { SortTabs } from "@/app/contents/(list)/_components/SortTabs";
import { TypeTabs } from "@/app/contents/(list)/_components/TypeTabs";
import { LIST_TEXT } from "@/app/contents/(list)/_constants/list";
import { parseListParams, type SearchParams } from "@/app/contents/(list)/_utils/listParams";

type ListHeaderProps = {
  // 「N 件のゲーム」の行（取得したデータで決まるため、取得中はスケルトンを渡す）
  summary: ReactNode;
  // 絞り込み中のカテゴリ名（取得中は未定）
  categoryName?: string;
};

function toSearchParams(searchParams: URLSearchParams): SearchParams {
  const result: SearchParams = {};
  for (const key of new Set(searchParams.keys())) {
    result[key] = searchParams.getAll(key);
  }
  return result;
}

// 一覧画面の見出し・種類タブ・検索・並び順。データを使わず URL だけで決まるため、
// 一覧の取得中も移動先の URL（ListNavigation の楽観的なクエリ）で表示し、タブを押したらすぐに切り替わるようにする
export function ListHeader({ summary, categoryName }: ListHeaderProps) {
  const params = parseListParams(toSearchParams(useListNavigation().query));
  const text = LIST_TEXT[params.type ?? "ALL"];

  return (
    <>
      <Breadcrumb items={[{ label: text.title }]} />

      <div className="flex flex-col gap-2">
        <Text variant="title" as="h1" className="leading-9 tracking-[-0.75px]">
          {text.title}
        </Text>
        <Text as="p" tone="muted" className="text-base">
          {summary}
        </Text>
      </div>

      <TypeTabs params={params} />

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <ContentSearchForm params={params} />
        <SortTabs params={params} />
        {params.category && <ActiveCategory params={params} categoryName={categoryName ?? params.category} />}
      </div>
    </>
  );
}
