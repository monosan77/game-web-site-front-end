import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type TurnSide = {
  // 「あなた」「CPU」など
  label: string;
  // 石・マークなど、どちらの側かを表す小さな印
  mark: ReactNode;
  // 石の数など、名前の横に出す値
  value?: ReactNode;
};

type TurnIndicatorProps = {
  sides: [TurnSide, TurnSide];
  // 手番の側（0 / 1）。どちらでもない（対戦の終わりなど）ときは null
  active: 0 | 1 | null;
  // 手番の側に出す一言（CPU の「考え中…」など）。未指定なら「の番」
  activeNote?: [string, string];
};

// CPU と順番に打つゲームの、手番の表示。手番の側を枠で強調する
export function TurnIndicator({ sides, active, activeNote = ["の番", "の番"] }: TurnIndicatorProps) {
  return (
    <div className="grid w-full grid-cols-2 gap-2" aria-live="polite">
      {sides.map((side, index) => {
        const isActive = active === index;
        return (
          <div
            key={side.label}
            className={cn(
              "flex items-center gap-2 rounded-xl border-2 px-3 py-1.5 transition-colors",
              isActive ? "border-primary bg-primary/10" : "border-transparent bg-slate-100",
              index === 1 && "flex-row-reverse text-right",
            )}
          >
            <span className="shrink-0">{side.mark}</span>
            <div className="flex min-w-0 flex-1 flex-col leading-tight">
              <span className="truncate text-xs font-bold text-muted-foreground">
                {side.label}
                {isActive && <span className="text-primary">{activeNote[index]}</span>}
              </span>
              {side.value !== undefined && (
                <span className="text-xl font-extrabold text-foreground tabular-nums">{side.value}</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
