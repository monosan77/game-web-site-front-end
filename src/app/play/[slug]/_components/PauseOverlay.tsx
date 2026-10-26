import { Play } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";

// 一時停止中にゲームの上へ重ねる表示
export function PauseOverlay({ onResume, keyLabel }: { onResume: () => void; keyLabel: string }) {
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 rounded-2xl bg-background/70 backdrop-blur-sm">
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
