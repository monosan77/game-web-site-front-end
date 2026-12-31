import { Play } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { cn } from "@/lib/utils";

type PauseOverlayProps = {
  onResume: () => void;
  keyLabel: string;
  // 角を丸めない（画面いっぱいのゲーム）
  square?: boolean;
};

// 一時停止中にゲームの上へ重ねる表示
export function PauseOverlay({ onResume, keyLabel, square }: PauseOverlayProps) {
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
      <Text variant="label" tone="muted" className="hidden font-normal pointer-fine:block">
        {keyLabel}でも再開できます
      </Text>
    </div>
  );
}
