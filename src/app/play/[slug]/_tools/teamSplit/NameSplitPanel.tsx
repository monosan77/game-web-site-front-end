import { useEffect, useRef, useState } from "react";
import { Check, Copy, Crown, Shuffle, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { ItemListEditor } from "@/app/play/[slug]/_tools/ItemListEditor";
import {
  MAX_MEMBERS,
  MAX_NAME_LENGTH,
  MIN_MEMBERS,
  TEAM_COLORS,
  TEAM_COUNT_RANGE,
  TEAM_SIZE_RANGE,
} from "@/app/play/[slug]/_tools/teamSplit/constants";
import { dealOrder, resultText, teamName, teamSizes, type SplitMode } from "@/app/play/[slug]/_tools/teamSplit/logic";
import { Stepper } from "@/app/play/[slug]/_tools/Stepper";
import { useTeamSplit } from "@/app/play/[slug]/_tools/teamSplit/useTeamSplit";

const COPIED_MS = 2000;

// 名前を入れて分ける
export function NameSplitPanel() {
  const team = useTeamSplit();
  const { settings, filledCount, count, teams, revealed, resultCount, dealing } = team;
  const canSplit = filledCount >= MIN_MEMBERS;
  const sizes = teamSizes(filledCount, count);

  // 分けたら結果までスクロールする
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (resultCount > 0) resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [resultCount]);

  // 結果をコピーしたことを少しの間だけ表示する
  const [copiedCount, setCopiedCount] = useState(0);
  useEffect(() => {
    if (copiedCount === 0) return;
    const id = window.setTimeout(() => setCopiedCount(0), COPIED_MS);
    return () => window.clearTimeout(id);
  }, [copiedCount]);
  async function copy() {
    if (!teams) return;
    try {
      await navigator.clipboard.writeText(resultText(teams, settings.leader));
      setCopiedCount((n) => n + 1);
    } catch {
      // コピーできない環境では何もしない
    }
  }

  // 配った順番での番号（team:position → 何人目か）
  const order = teams ? dealOrder(teams) : [];
  const dealtAt = new Map(order.map((o, i) => [`${o.team}:${o.position}`, i]));

  const modes: { value: SplitMode; label: string }[] = [
    { value: "teams", label: "チーム数で分ける" },
    { value: "size", label: "1チームの人数で分ける" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
            <Users size={16} />
            メンバー
          </h2>
          <span className={cn("text-xs font-bold tabular-nums", canSplit ? "text-muted-foreground" : "text-rose-600")}>
            {filledCount} / {MAX_MEMBERS} 人
          </span>
        </div>
        <ItemListEditor
          items={settings.members}
          maxItems={MAX_MEMBERS}
          maxLength={MAX_NAME_LENGTH}
          placeholder="名前を入力"
          disabled={dealing}
          onUpdate={team.updateMember}
          onInsert={team.insertMembers}
          onRemove={team.removeMember}
          onClear={team.clearMembers}
        />
      </section>

      <section className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-card p-4">
        <div role="radiogroup" aria-label="分け方" className="flex w-full rounded-full bg-slate-200 p-1">
          {modes.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={settings.mode === value}
              onClick={() => team.update({ mode: value })}
              className={cn(
                "flex-1 rounded-full px-2 py-1.5 text-sm font-bold transition-colors",
                settings.mode === value ? "bg-card text-foreground shadow" : "text-muted-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        {settings.mode === "teams" ? (
          <Stepper
            label="チーム数"
            value={settings.teamCount}
            min={TEAM_COUNT_RANGE.min}
            max={TEAM_COUNT_RANGE.max}
            unit="チーム"
            onChange={(teamCount) => team.update({ teamCount })}
          />
        ) : (
          <Stepper
            label="1チームの人数"
            value={settings.teamSize}
            min={TEAM_SIZE_RANGE.min}
            max={TEAM_SIZE_RANGE.max}
            unit="人"
            onChange={(teamSize) => team.update({ teamSize })}
          />
        )}
        <p className="text-center text-xs font-bold text-muted-foreground tabular-nums">
          {canSplit
            ? `→ ${count}チーム（${sizes.map((s) => `${s}人`).join("・")}）`
            : `メンバーを${MIN_MEMBERS}人以上入れてください`}
        </p>
        <label className="flex items-center gap-2 text-sm font-bold text-foreground">
          <input
            type="checkbox"
            checked={settings.leader}
            onChange={(e) => team.update({ leader: e.target.checked })}
            className="size-4 accent-primary"
          />
          各チームのリーダーも決める
        </label>
      </section>

      <Button
        size="lg"
        onClick={team.split}
        disabled={!canSplit || dealing}
        className="h-14 w-full text-lg font-extrabold"
      >
        <Shuffle className="size-5" />
        {teams ? "分け直す" : "チームに分ける"}
      </Button>

      {teams && (
        <div ref={resultRef} className="flex scroll-mt-4 flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">結果</h2>
            <Button size="sm" variant="outline" onClick={copy} disabled={dealing}>
              {copiedCount > 0 ? <Check /> : <Copy />}
              {copiedCount > 0 ? "コピーしました" : "テキストでコピー"}
            </Button>
          </div>
          {/* 配っている途中に押すと、すぐ全部見せる */}
          <div
            key={resultCount}
            onClick={team.revealAll}
            className={cn("grid grid-cols-1 gap-3 sm:grid-cols-2", dealing && "cursor-pointer")}
          >
            {teams.map((members, t) => (
              <section key={t} className="overflow-hidden rounded-2xl border border-border bg-card">
                <h3
                  className="flex items-center justify-between px-4 py-2 text-sm font-extrabold text-slate-900"
                  style={{ backgroundColor: TEAM_COLORS[t % TEAM_COLORS.length] }}
                >
                  {teamName(t)}
                  <span className="text-xs tabular-nums">{members.length}人</span>
                </h3>
                <ul className="flex min-h-[3rem] flex-wrap gap-1.5 p-3">
                  {members.map((name, p) => {
                    if ((dealtAt.get(`${t}:${p}`) ?? 0) >= revealed) return null;
                    const isLeader = settings.leader && p === 0;
                    return (
                      <li
                        key={p}
                        className={cn(
                          "flex animate-result-pop items-center gap-1 rounded-full px-2.5 py-1 text-sm font-bold motion-reduce:animate-none",
                          isLeader ? "bg-amber-100 text-amber-800" : "bg-muted text-foreground",
                        )}
                      >
                        {isLeader && <Crown size={14} aria-label="リーダー" />}
                        {name}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
