"use client";

import { ArrowLeft, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useLeavePlay } from "@/app/play/[slug]/_hooks/useLeavePlay";
import { setSoundEnabled, useSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

type PlayHeaderProps = {
  slug: string;
  title: string;
  // 未指定ならリスタートボタンを出さない（ゲームが未対応の場合）
  onRestart?: () => void;
  // 一時停止できるゲームのみ指定する
  pause?: {
    paused: boolean;
    disabled: boolean;
    onToggle: () => void;
  };
  // 効果音のあるゲーム・ツールでは、音のオン・オフボタンを出す
  sound?: boolean;
};

function SoundToggle() {
  const enabled = useSoundEnabled();
  return (
    <Button
      variant="outline"
      size="icon-lg"
      onClick={() => setSoundEnabled(!enabled)}
      aria-label={enabled ? "音をオフにする" : "音をオンにする"}
      aria-pressed={!enabled}
    >
      {enabled ? <Volume2 className="size-[18px]" /> : <VolumeX className="size-[18px] text-muted-foreground" />}
    </Button>
  );
}

export function PlayHeader({ slug, title, onRestart, pause, sound }: PlayHeaderProps) {
  const leavePlay = useLeavePlay(slug);

  return (
    <header className="grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-sm sm:px-6">
      <Button
        variant="ghost"
        size="lg"
        onClick={leavePlay}
        aria-label="プレイを終了して戻る"
        className="justify-self-start px-3 text-muted-foreground"
      >
        <ArrowLeft className="size-[18px]" />
        戻る
      </Button>

      <Text as="h1" variant="heading" className="truncate">
        {title}
      </Text>

      <div className="flex items-center gap-2 justify-self-end">
        {sound && <SoundToggle />}
        {pause && (
          <Button
            variant="outline"
            size="icon-lg"
            onClick={pause.onToggle}
            disabled={pause.disabled}
            aria-label={pause.paused ? "再開" : "一時停止"}
          >
            {pause.paused ? <Play className="size-[18px]" /> : <Pause className="size-[18px]" />}
          </Button>
        )}
        {onRestart && (
          <Button
            variant="outline"
            size="lg"
            onClick={onRestart}
            aria-label="リスタート"
            className="px-3 font-bold sm:px-4"
          >
            <RotateCcw className="size-[18px]" />
            <span className="hidden sm:inline">リスタート</span>
          </Button>
        )}
      </div>
    </header>
  );
}
