import { HelpCircle, RotateCcw, Settings2, Ticket } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PEOPLE_RANGE, TEAM_COLORS, TEAM_COUNT_RANGE } from "@/app/play/[slug]/_tools/teamSplit/constants";
import { teamName, teamSizes } from "@/app/play/[slug]/_tools/teamSplit/logic";
import { Stepper } from "@/app/play/[slug]/_tools/Stepper";
import { useTeamDraw } from "@/app/play/[slug]/_tools/teamSplit/useTeamDraw";

function teamColor(team: number): string {
  return TEAM_COLORS[team % TEAM_COLORS.length];
}

// くじ引きで分ける（名前の入力なし）。1台のスマホを順番に回して、1人ずつタップしてくじを引く
export function DrawPanel() {
  const draw = useTeamDraw();
  const { settings, teamCount, phase, deck, drawn, currentTeam } = draw;

  if (phase === "setup") {
    const sizes = teamSizes(settings.people, teamCount);
    return (
      <div className="flex flex-col gap-6">
        <section className="flex flex-col items-center gap-5 rounded-2xl border border-border bg-card p-5">
          <div className="flex flex-col items-center gap-2">
            <span className="text-sm font-bold text-muted-foreground">何人で分ける？</span>
            <Stepper
              label="人数"
              value={settings.people}
              min={PEOPLE_RANGE.min}
              max={PEOPLE_RANGE.max}
              unit="人"
              onChange={draw.setPeople}
            />
          </div>
          <div className="flex flex-col items-center gap-2">
            <span className="text-sm font-bold text-muted-foreground">いくつのチームに？</span>
            <Stepper
              label="チーム数"
              value={teamCount}
              min={TEAM_COUNT_RANGE.min}
              max={Math.min(TEAM_COUNT_RANGE.max, settings.people)}
              unit="チーム"
              onChange={draw.setTeamCount}
            />
          </div>
          <p className="text-center text-xs font-bold text-muted-foreground tabular-nums">
            → {sizes.map((size, i) => `${teamName(i).replace("チーム ", "")}：${size}人`).join(" / ")}
          </p>
        </section>
        <Button size="lg" onClick={draw.start} className="h-14 w-full text-lg font-extrabold">
          <Ticket className="size-5" />
          くじを作る
        </Button>
        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          スマホを順番に回して、1人ずつタップしてくじを引きます。
          <br />
          誰がどの順番で引いても、チームの人数はぴったりそろいます。
        </p>
      </div>
    );
  }

  if (phase === "done") {
    // チームごとの「何番目に引いた人か」
    const members = Array.from({ length: teamCount }, (_, team) => deck.flatMap((t, i) => (t === team ? [i + 1] : [])));
    return (
      <div className="flex flex-col gap-4">
        <h2 className="text-center text-lg font-extrabold">全員引き終わりました！</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {members.map((numbers, team) => (
            <section key={team} className="overflow-hidden rounded-2xl border border-border bg-card">
              <h3
                className="flex items-center justify-between px-4 py-2 text-sm font-extrabold text-slate-900"
                style={{ backgroundColor: teamColor(team) }}
              >
                {teamName(team)}
                <span className="text-xs tabular-nums">{numbers.length}人</span>
              </h3>
              <p className="p-3 text-sm font-bold text-muted-foreground tabular-nums">
                {numbers.map((n) => `${n}番目`).join("・")}に引いた人
              </p>
            </section>
          ))}
        </div>
        <div className="flex gap-3">
          <Button variant="outline" size="lg" onClick={draw.reset} className="h-12 flex-1 font-bold">
            <Settings2 className="size-[18px]" />
            設定を変える
          </Button>
          <Button size="lg" onClick={draw.start} className="h-12 flex-1 font-bold">
            <RotateCcw className="size-[18px]" />
            もう一度引く
          </Button>
        </div>
      </div>
    );
  }

  // hidden / revealed: 大きなカード1枚。タップで引く → タップで隠して次の人へ
  const revealed = phase === "revealed" && currentTeam !== null;
  const turn = revealed ? drawn : drawn + 1;
  const last = drawn >= deck.length;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-center text-sm font-bold text-muted-foreground tabular-nums">
        {turn} / {deck.length} 人目
      </p>
      <button
        type="button"
        onClick={revealed ? draw.next : draw.draw}
        aria-label={revealed ? "隠して次の人へ" : "くじを引く"}
        className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 rounded-3xl border-4 border-white shadow-xl transition-colors"
        style={{ backgroundColor: revealed ? teamColor(currentTeam) : "#334155" }}
      >
        {revealed ? (
          <span
            key={drawn}
            className="flex animate-result-pop flex-col items-center gap-2 text-slate-900 motion-reduce:animate-none"
          >
            <span className="text-base font-extrabold tracking-widest">あなたは</span>
            <span className="text-5xl font-extrabold sm:text-6xl">{teamName(currentTeam)}</span>
          </span>
        ) : (
          <span className="flex flex-col items-center gap-3 text-white">
            <HelpCircle className="size-16 opacity-80" strokeWidth={1.5} />
            <span className="text-xl font-extrabold">{turn}人目の人</span>
            <span className="text-sm font-bold opacity-80">タップしてくじを引く</span>
          </span>
        )}
      </button>
      <p className="h-5 text-center text-sm font-bold text-muted-foreground">
        {revealed
          ? last
            ? "タップして結果を見る"
            : "確認したら、タップして隠してから次の人へ"
          : "ほかの人には見せないように"}
      </p>
      <Button variant="ghost" size="sm" onClick={draw.reset} className="self-center text-muted-foreground">
        やめて設定に戻る
      </Button>
    </div>
  );
}
