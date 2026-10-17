"use client";

import { Tabs } from "@base-ui/react/tabs";
import { ContentCard } from "@/components/common/ContentCard";
import type { ContentSummary } from "@/types/content";
import type { Profile } from "@/types/profile";
import { PROFILE_TABS, type ProfileTab } from "@/app/profile/_constants/profile";
import { MyRankingList } from "@/app/profile/_components/MyRankingList";
import { ProfileEmpty } from "@/app/profile/_components/ProfileEmpty";

function ContentGrid({ contents }: { contents: ContentSummary[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
      {contents.map((content) => (
        <ContentCard key={content.id} content={content} />
      ))}
    </div>
  );
}

// お気に入り／最近プレイ／マイランキングのタブ（URLは変えない。docs/screen-transition.md「モード内遷移」）
export function ProfileTabs({ profile }: { profile: Profile }) {
  const [favoritesTab, recentTab, rankingsTab] = PROFILE_TABS;

  return (
    <Tabs.Root defaultValue={"favorites" satisfies ProfileTab} className="flex flex-col gap-7">
      <Tabs.List className="flex gap-1 rounded-2xl border border-border bg-secondary p-1">
        {PROFILE_TABS.map(({ value, label, icon: Icon }) => (
          <Tabs.Tab
            key={value}
            value={value}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-[18px] py-2.5 text-sm leading-5 font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-active:bg-card data-active:text-foreground data-active:shadow-sm"
          >
            <Icon size={15} />
            {label}
          </Tabs.Tab>
        ))}
      </Tabs.List>

      <Tabs.Panel value={favoritesTab.value} className="outline-none">
        {profile.favoriteGames.length > 0 ? (
          <ContentGrid contents={profile.favoriteGames} />
        ) : (
          <ProfileEmpty
            icon={favoritesTab.icon}
            message="お気に入りはまだありません"
            description="気になるゲームやツールをお気に入りに追加しよう。"
          />
        )}
      </Tabs.Panel>

      <Tabs.Panel value={recentTab.value} className="outline-none">
        {profile.recentlyPlayedGames.length > 0 ? (
          <ContentGrid contents={profile.recentlyPlayedGames} />
        ) : (
          <ProfileEmpty
            icon={recentTab.icon}
            message="まだプレイしたゲームはありません"
            description="ゲームをプレイすると、ここに表示されます。"
          />
        )}
      </Tabs.Panel>

      <Tabs.Panel value={rankingsTab.value} className="outline-none">
        {profile.myRankings.length > 0 ? (
          <MyRankingList rankings={profile.myRankings} />
        ) : (
          <ProfileEmpty
            icon={rankingsTab.icon}
            message="ランキングに参加したゲームはありません"
            description="ゲームをプレイしてスコアを登録しよう。"
          />
        )}
      </Tabs.Panel>
    </Tabs.Root>
  );
}
