import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";

type StepperProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (value: number) => void;
  // 1回押したときに増減する量（既定は 1）
  step?: number;
  // 数の見せ方（既定はそのまま。金額ならカンマ付きなど）
  format?: (value: number) => string;
};

// − / ＋ で数を選ぶ（チーム数・人数・金額の差）
export function Stepper({ label, value, min, max, unit, onChange, step = 1, format = String }: StepperProps) {
  return (
    <div className="flex items-center gap-2" role="group" aria-label={label}>
      <Button
        variant="outline"
        size="icon-lg"
        onClick={() => onChange(Math.max(min, value - step))}
        disabled={value <= min}
        aria-label={`${label}を減らす`}
      >
        <Minus />
      </Button>
      <span className="min-w-20 text-center text-xl font-extrabold tabular-nums">
        {format(value)}
        <span className="ml-0.5 text-sm text-muted-foreground">{unit}</span>
      </span>
      <Button
        variant="outline"
        size="icon-lg"
        onClick={() => onChange(Math.min(max, value + step))}
        disabled={value >= max}
        aria-label={`${label}を増やす`}
      >
        <Plus />
      </Button>
    </div>
  );
}
