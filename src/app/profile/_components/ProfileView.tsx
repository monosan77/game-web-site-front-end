"use client";

import { CircleUser } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { ROUTES } from "@/constants/routes";
import { useLoginModal } from "@/hooks/useLoginModal";
import { useMe } from "@/hooks/useMe";
import { DeleteAccountButton } from "@/app/profile/_components/DeleteAccountButton";
import { LogoutButton } from "@/app/profile/_components/LogoutButton";
import { ProfileCard } from "@/app/profile/_components/ProfileCard";
import { ProfileTabs } from "@/app/profile/_components/ProfileTabs";
import { useProfile } from "@/app/profile/_hooks/useProfile";

const LAYOUT_CLASS = "grid grid-cols-1 gap-8 md:grid-cols-4";
const SIDEBAR_CLASS = "flex flex-col gap-4 md:col-span-1";
const MAIN_CLASS = "md:col-span-3";

function ProfileSkeleton() {
  return (
    <div className={LAYOUT_CLASS} aria-busy="true" aria-label="読み込み中">
      <div className={SIDEBAR_CLASS}>
        <div className="h-[387px] animate-pulse rounded-3xl bg-muted" />
        <div className="h-12 animate-pulse rounded-2xl bg-muted" />
      </div>
      <div className={`${MAIN_CLASS} flex flex-col gap-7`}>
        <div className="h-[50px] animate-pulse rounded-2xl bg-muted" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[250px] animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      </div>
    </div>
  );
}

function MessagePanel({ title, description, action }: { title: string; description: string; action: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border py-20 text-center">
      <CircleUser size={32} strokeWidth={1.5} absoluteStrokeWidth className="text-muted-foreground" />
      <div className="flex flex-col gap-1">
        <Text variant="subheading">{title}</Text>
        <Text tone="muted">{description}</Text>
      </div>
      {action}
    </div>
  );
}

// ログイン必須の画面。未ログインで直接アクセスした場合はログインを促す
export function ProfileView() {
  const { data: me, isPending: mePending } = useMe();
  const { open } = useLoginModal();
  const loggedIn = Boolean(me);
  const { data: profile, isPending, isError, refetch } = useProfile(loggedIn);

  if (mePending || (loggedIn && isPending)) {
    return <ProfileSkeleton />;
  }

  if (!loggedIn) {
    return (
      <MessagePanel
        title="ログインが必要です"
        description="プロフィールを見るには、ログインしてください。"
        action={<Button onClick={() => open({ redirectTo: ROUTES.profile })}>ログイン</Button>}
      />
    );
  }

  if (isError || !profile) {
    return (
      <MessagePanel
        title="プロフィールを読み込めませんでした"
        description="時間をおいてから、もう一度お試しください。"
        action={<Button onClick={() => refetch()}>再読み込み</Button>}
      />
    );
  }

  return (
    <div className={LAYOUT_CLASS}>
      <div className={`${SIDEBAR_CLASS} self-start`}>
        <ProfileCard profile={profile} />
        <LogoutButton />
        {/* 誤って押さないよう、目立たない文字のリンクにする */}
        <DeleteAccountButton />
      </div>
      <div className={MAIN_CLASS}>
        <ProfileTabs profile={profile} />
      </div>
    </div>
  );
}
