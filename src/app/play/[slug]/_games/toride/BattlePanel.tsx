import { ArrowUp, Coins, Crosshair, Swords, Undo2 } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ENEMIES, type EnemyKind } from "@/app/play/[slug]/_games/toride/enemies";
import { Sprite } from "@/app/play/[slug]/_games/toride/Sprite";
import type { Stage } from "@/app/play/[slug]/_games/toride/stages";
import { MAX_LEVEL, towerName, TOWERS, type TowerKind } from "@/app/play/[slug]/_games/toride/towers";
import type { useBattle } from "@/app/play/[slug]/_games/toride/useBattle";

type Controls = ReturnType<typeof useBattle>;

const ACTION =
  "flex cursor-pointer touch-manipulation items-center justify-center rounded-xl font-extrabold transition-transform outline-offset-2 focus-visible:outline-3 focus-visible:outline-sky-500 active:scale-[0.97] disabled:cursor-default disabled:active:scale-100";

function Price({ value, enough }: { value: number; enough: boolean }) {
  return (
    <span className={cn("flex items-center gap-0.5 tabular-nums", !enough && "text-rose-600")}>
      <Coins className="size-3.5" />
      {value}
    </span>
  );
}

// 波に出る敵の種類と数（出る順）
function countEnemies(stage: Stage, wave: number): [EnemyKind, number][] {
  const counts = new Map<EnemyKind, number>();
  for (const { kind, count } of stage.waves[wave] ?? []) counts.set(kind, (counts.get(kind) ?? 0) + count);
  return [...counts];
}

// 何も選んでいないとき: 次の波の予告と、波を呼ぶボタン
function NextWave({ stage, view, nextWave }: { stage: Stage } & Pick<Controls, "view" | "nextWave">) {
  const last = view.wave >= stage.waves.length;
  const enemies = countEnemies(stage, last ? view.wave - 1 : view.wave);
  // はじめて出る種類を優先して、特徴を1つ知らせる
  const seen = new Set(stage.waves.slice(0, view.wave).flatMap((groups) => groups.map(({ kind }) => kind)));
  const [featured] = enemies.find(([kind]) => !seen.has(kind)) ?? enemies[enemies.length - 1];
  return (
    <div className="flex h-full gap-2 landscape:flex-col">
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 landscape:justify-start">
        <span className="text-xs font-bold text-slate-500">{last ? "最後の波" : `次の波（${view.wave + 1}）`}</span>
        <span className="flex flex-wrap gap-x-1 sm:gap-x-2">
          {enemies.map(([kind, count]) => (
            <span
              key={kind}
              className="flex items-center text-xs font-extrabold text-slate-800 tabular-nums sm:text-sm"
            >
              <Sprite enemy={kind} className="size-6 sm:size-7" />×{count}
            </span>
          ))}
        </span>
        {/* 横長の広い画面では、出る敵の特徴を全部見せる */}
        <ul className="hidden flex-col gap-2 pt-1 landscape:flex landscape:short:hidden">
          {enemies.map(([kind]) => (
            <li key={kind} className="flex items-center gap-2 text-xs leading-snug text-slate-600">
              <Sprite enemy={kind} className="size-9 shrink-0" />
              <span>
                <strong className="block text-sm text-slate-900">{ENEMIES[kind].name}</strong>
                {ENEMIES[kind].text}
              </span>
            </li>
          ))}
        </ul>
        <span className="line-clamp-2 text-xs leading-tight text-slate-600 landscape:not-short:hidden">
          <strong className="text-slate-900">{ENEMIES[featured].name}</strong>: {ENEMIES[featured].text}
        </span>
      </div>
      <button
        type="button"
        data-testid="toride-next"
        disabled={!view.canCall}
        onClick={nextWave}
        className={cn(
          ACTION,
          "w-[6.75rem] shrink-0 flex-col gap-0.5 bg-rose-600 text-sm text-white shadow disabled:bg-slate-200 disabled:text-slate-500 landscape:h-14 landscape:w-full",
        )}
      >
        {last ? (
          "守りきれ！"
        ) : view.canCall ? (
          <>
            <span className="flex items-center gap-1">
              <Swords className="size-4" />
              {view.wave === 0 ? "開戦！" : "波を呼ぶ"}
            </span>
            {view.nextIn !== null && (
              <span className="flex items-center gap-1 text-xs font-bold tabular-nums">
                あと{view.nextIn}秒{view.early > 0 && ` ・ +${view.early}`}
                {view.early > 0 && <Coins className="size-3" />}
              </span>
            )}
          </>
        ) : (
          "進軍中"
        )}
      </button>
    </div>
  );
}

// 空いているマスを選んだとき: 置く砦を選ぶ
function BuildMenu({
  stage,
  view,
  choose,
  buildChosen,
}: { stage: Stage } & Pick<Controls, "view" | "choose" | "buildChosen">) {
  const { choice, gold } = view;
  return (
    <div className="flex h-full flex-col gap-1.5">
      <div className="grid grid-cols-4 gap-1.5 landscape:grid-cols-2">
        {stage.towers.map((kind: TowerKind) => {
          const { name, cost } = TOWERS[kind];
          return (
            <button
              key={kind}
              type="button"
              data-testid="toride-build"
              aria-label={`${name} ${cost}`}
              aria-pressed={choice === kind}
              onClick={() => choose(kind)}
              className={cn(
                ACTION,
                "h-14 gap-0.5 border-2 bg-white text-xs text-slate-800",
                choice === kind ? "border-blue-600 bg-blue-50" : "border-slate-200",
                gold < cost && "opacity-60",
              )}
            >
              <Sprite tower={kind} className="-mx-0.5 size-9 shrink-0 sm:size-10" />
              <span className="flex flex-col items-start leading-tight">
                {name.replace("の砦", "")}
                <Price value={cost} enough={gold >= cost} />
              </span>
            </button>
          );
        })}
      </div>
      {choice ? (
        <div className="flex min-h-0 flex-1 items-center gap-2 landscape:flex-none landscape:flex-col landscape:items-stretch">
          <span className="line-clamp-2 min-w-0 flex-1 text-xs leading-tight text-slate-700">
            {TOWERS[choice].text}
          </span>
          <button
            type="button"
            data-testid="toride-place"
            disabled={gold < TOWERS[choice].cost}
            onClick={() => buildChosen(choice)}
            className={cn(
              ACTION,
              "h-9 w-24 shrink-0 bg-blue-600 text-sm text-white disabled:bg-slate-200 disabled:text-slate-500 landscape:w-full",
            )}
          >
            {gold < TOWERS[choice].cost ? "お金不足" : "ここに置く"}
          </button>
        </div>
      ) : (
        <span className="flex flex-1 items-center text-xs text-slate-600 landscape:flex-none">
          砦を選ぶと、届く範囲が見えます
        </span>
      )}
    </div>
  );
}

function UpgradeButton({
  title,
  text,
  cost,
  gold,
  onClick,
}: {
  title: ReactNode;
  text: string;
  cost: number;
  gold: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      data-testid="toride-upgrade"
      disabled={gold < cost}
      onClick={onClick}
      className={cn(
        ACTION,
        "min-w-0 flex-1 flex-col gap-0.5 border-2 border-amber-400 bg-amber-50 px-1.5 py-1 text-slate-900 disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-500",
      )}
    >
      <span className="flex w-full items-center justify-center gap-1.5 text-xs whitespace-nowrap">
        {title}
        <Price value={cost} enough={gold >= cost} />
      </span>
      <span className="line-clamp-2 text-[11px] leading-[1.2] font-medium">{text}</span>
    </button>
  );
}

// 建てた砦を選んだとき: 強くする・進化させる・狙いを変える・売る
function TowerMenu({
  view,
  strengthen,
  sellTower,
  switchAim,
}: Pick<Controls, "view" | "strengthen" | "sellTower" | "switchAim">) {
  const { tower, gold } = view;
  if (!tower) return null;
  const { kind, level, branch, aim, cost, price } = tower;
  const type = TOWERS[kind];
  const now = branch ? type.evolutions[branch].stats : type.levels[level - 1];
  const next = !branch && level < MAX_LEVEL ? type.levels[level] : null;
  return (
    <div className="flex h-full flex-col gap-1 landscape:gap-2">
      <div className="flex items-center gap-1.5 landscape:flex-wrap">
        <Sprite tower={kind} level={level} branch={branch} className="-my-1 size-8 shrink-0" />
        <span className="min-w-0 flex-1 truncate text-sm font-extrabold text-slate-900 landscape:basis-[70%]">
          {towerName(kind, branch)}
          {!branch && <span className="ml-1 text-xs text-slate-500">Lv.{level}</span>}
        </span>
        <button
          type="button"
          onClick={switchAim}
          aria-label={`狙う敵: ${aim === "first" ? "先頭" : "強敵"}。押すと変わる`}
          className={cn(
            ACTION,
            "h-7 gap-1 border border-slate-300 landscape:h-9 landscape:flex-1 bg-white px-2 text-xs text-slate-800",
          )}
        >
          <Crosshair className="size-3.5" />
          {aim === "first" ? "先頭" : "強敵"}
        </button>
        <button
          type="button"
          data-testid="toride-sell"
          onClick={sellTower}
          aria-label={`売る ${price}`}
          className={cn(
            ACTION,
            "h-7 gap-1 border border-slate-300 landscape:h-9 landscape:flex-1 bg-white px-2 text-xs text-slate-800",
          )}
        >
          <Undo2 className="size-3.5" />売 +{price}
        </button>
      </div>
      <div className="flex min-h-0 flex-1 gap-1.5 landscape:flex-none landscape:flex-col">
        {cost === null ? (
          <span className="flex flex-1 items-center justify-center rounded-xl bg-amber-50 px-2 text-xs font-bold text-amber-900 landscape:py-3">
            {branch && type.evolutions[branch].text}
          </span>
        ) : next ? (
          <UpgradeButton
            title={
              <>
                <ArrowUp className="size-3.5" />
                Lv.{level + 1}に強化
              </>
            }
            text={`攻撃 ${now.damage}→${next.damage} ・ 射程 ${now.range}→${next.range}`}
            cost={cost}
            gold={gold}
            onClick={() => strengthen(null)}
          />
        ) : (
          (["a", "b"] as const).map((key) => (
            <UpgradeButton
              key={key}
              title={type.evolutions[key].name.replace("の砦", "")}
              text={type.evolutions[key].text}
              cost={cost}
              gold={gold}
              onClick={() => strengthen(key)}
            />
          ))
        )}
      </div>
    </div>
  );
}

export function BattlePanel({ stage, controls }: { stage: Stage; controls: Controls }) {
  const { view } = controls;
  return (
    <div className="h-[104px] rounded-2xl bg-white p-1.5 ring-1 ring-slate-200 landscape:h-auto landscape:min-h-0 landscape:flex-1 landscape:overflow-y-auto landscape:p-2">
      {view.tower ? (
        <TowerMenu {...controls} />
      ) : view.selected ? (
        <BuildMenu stage={stage} {...controls} />
      ) : (
        <NextWave stage={stage} {...controls} />
      )}
    </div>
  );
}
