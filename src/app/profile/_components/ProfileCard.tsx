"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import type { Profile } from "@/types/profile";
import { ProfileAvatar } from "@/app/profile/_components/ProfileAvatar";
import { ProfileEditForm } from "@/app/profile/_components/ProfileEditForm";

function StatBox({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center gap-0.5 rounded-2xl border border-border bg-secondary p-3">
      <Text as="span" variant="subheading" className="leading-6">
        {value.toLocaleString()}
      </Text>
      <Text as="span" tone="muted" className="text-2xs">
        {label}
      </Text>
    </div>
  );
}

// 左カラムのプロフィールカード。「編集」でカード内がインライン編集フォームに切り替わる
export function ProfileCard({ profile }: { profile: Profile }) {
  const [editing, setEditing] = useState(false);

  return (
    <div className="flex w-full flex-col items-center gap-4 rounded-3xl border border-border bg-card p-6">
      <ProfileAvatar iconUrl={profile.iconUrl} nickname={profile.nickname} />

      {editing ? (
        <ProfileEditForm profile={profile} onDone={() => setEditing(false)} />
      ) : (
        <>
          <div className="flex w-full flex-col items-center gap-2 text-center">
            <Text as="h1" variant="heading" className="w-full text-lg leading-7 break-words">
              {profile.nickname}
            </Text>
            {profile.bio && (
              <Text as="p" tone="muted" className="w-full text-xs leading-[19.5px] break-words whitespace-pre-wrap">
                {profile.bio}
              </Text>
            )}
          </div>

          <div className="grid w-full grid-cols-2 gap-2">
            <StatBox value={profile.recentlyPlayedGames.length} label="プレイ済み" />
            <StatBox value={profile.favoriteGames.length} label="お気に入り" />
          </div>

          <Button
            variant="outline"
            onClick={() => setEditing(true)}
            className="h-12 w-full gap-1 bg-card font-normal"
          >
            <Pencil size={13} className="size-[13px]" />
            編集
          </Button>
        </>
      )}
    </div>
  );
}
