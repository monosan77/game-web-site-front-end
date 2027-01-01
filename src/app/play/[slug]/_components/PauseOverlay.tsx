import { Music, Play } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { cn } from "@/lib/utils";
import { setMusicEnabled, useMusicEnabled } from "@/app/play/[slug]/_sound/soundSetting";

type PauseOverlayProps = {
  onResume: () => void;
  keyLabel: string;
  // 角を丸めない（画面いっぱいのゲーム）
  square?: boolean;
  // BGM のあるゲームでは、BGM だけのオン・オフを出す（音全体は、ヘッダーのボタンで消せる）
  music?: boolean;
};

function MusicToggle() {
  const enabled = useMusicEnabled();
  return (
    <Button
      variant="outline"
      size="lg"
      onClick={() => setMusicEnabled(!enabled)}
      aria-pressed={enabled}
      className="h-11 px-5"
    >
      <Music className="size-[18px]" />
      BGM: {enabled ? "オン" : "オフ"}
    </Button>
  );
}

// 一時停止中にゲームの上へ重ねる表示
export function PauseOverlay({ onResume, keyLabel, square, music }: PauseOverlayProps) {
  return (
    <div
      className={cn(
        "absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-background/70 backdrop-blur-sm",
        !square && "rounded-2xl",
      )}
    >
      <Text variant="heading">一時停止中</Text>
      <Button size="lg" onClick={onResume} className="h-11 px-8 font-bold shadow-lg">
        <Play className="size-[18px]" fill="currentColor" />
        再開
      </Button>
      {music && <MusicToggle />}
      <Text variant="label" tone="muted" className="hidden font-normal pointer-fine:block">
        {keyLabel}でも再開できます
      </Text>
    </div>
  );
}
