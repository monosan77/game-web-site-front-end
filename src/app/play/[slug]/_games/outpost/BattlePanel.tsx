import { ArrowUp, Boxes, Crosshair, Siren, Undo2, X } from "lucide-react";
import { useRef, type PointerEvent, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/utils";
import { ENEMIES, type EnemyKind } from "@/app/play/[slug]/_games/outpost/enemies";
import { Sprite } from "@/app/play/[slug]/_games/outpost/Sprite";
import type { Stage } from "@/app/play/[slug]/_games/outpost/stages";
import { ACCENT, CHOSEN, MUTED, PLAIN, PLATE, PRIMARY } from "@/app/play/[slug]/_games/outpost/theme";
import { MAX_LEVEL, towerName, TOWERS, type TowerKind, type TowerStats } from "@/app/play/[slug]/_games/outpost/towers";
import type { useBattle } from "@/app/play/[slug]/_games/outpost/useBattle";

type Controls = ReturnType<typeof useBattle>;

const ACTION = "flex items-center justify-center";

function Price({ value, enough }: { value: number; enough: boolean }) {
  return (
    <span className={cn("flex items-center gap-0.5 tabular-nums", !enough && "text-[#ff8a6a]")}>
      <Boxes className="size-3.5" />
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

type NextWaveProps = { stage: Stage; className?: string } & Pick<Controls, "view" | "nextWave">;

// 次の波の予告と、波を呼ぶボタン。縦長の画面ではマップの下のはしに重ね、横長の画面では右の欄に置く
export function NextWave({ stage, view, nextWave, className }: NextWaveProps) {
  const last = view.wave >= stage.waves.length;
  const enemies = countEnemies(stage, last ? view.wave - 1 : view.wave);
  // 中ボス・ボス、はじめて出る種類の順に優先して、特徴を1つ知らせる
  const seen = new Set(stage.waves.slice(0, view.wave).flatMap((groups) => groups.map(({ kind }) => kind)));
  const [featured] =
    enemies.find(([kind]) => ENEMIES[kind].boss) ??
    enemies.find(([kind]) => !seen.has(kind)) ??
    enemies[enemies.length - 1];
  return (
    <div className={cn("flex gap-1.5 landscape:min-h-0 landscape:flex-1 landscape:flex-col", className)}>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 bg-[#1b1a18]/85 px-2 py-1 landscape:justify-start landscape:gap-1 landscape:overflow-y-auto landscape:bg-transparent landscape:p-0">
        <span className="flex flex-wrap items-center gap-x-1.5">
          <span className={cn(MUTED, "text-xs font-bold landscape:not-short:w-full")}>
            {last ? "最後の波" : `次の波（${view.wave + 1}）`}
          </span>
          {enemies.map(([kind, count]) => (
            <span key={kind} className="flex items-center text-xs font-extrabold text-[#f3ede0] tabular-nums">
              <Sprite enemy={kind} className="size-6 sm:size-7" />×{count}
            </span>
          ))}
        </span>
        {/* 横長の広い画面では、出る敵の特徴を全部見せる */}
        <ul className="hidden flex-col gap-2 pt-1 landscape:flex landscape:short:hidden">
          {enemies.map(([kind]) => (
            <li key={kind} className="flex items-center gap-2 text-xs leading-snug text-[#b3aa99]">
              <Sprite enemy={kind} className="size-9 shrink-0" />
              <span>
                <strong className="block text-sm text-[#f3ede0]">{ENEMIES[kind].name}</strong>
                {ENEMIES[kind].text}
              </span>
            </li>
          ))}
        </ul>
        <span className="line-clamp-2 text-xs leading-tight text-[#cfc7b7] landscape:not-short:hidden">
          <strong className="text-[#f3ede0]">{ENEMIES[featured].name}</strong>: {ENEMIES[featured].text}
        </span>
      </div>
      <button
        type="button"
        data-testid="outpost-next"
        disabled={!view.canCall}
        onClick={nextWave}
        className={cn(
          PRIMARY,
          ACTION,
          "h-16 w-[6.75rem] shrink-0 flex-col gap-0.5 self-end text-sm shadow-lg landscape:h-14 landscape:w-full landscape:short:h-12",
          view.wave === 0 && view.towers > 0 && "ring-2 ring-[#ffe0b8]",
        )}
      >
        {last ? (
          "守りきれ"
        ) : view.canCall ? (
          <>
            <span className="flex items-center gap-1">
              <Siren className="size-4" />
              {view.wave === 0 ? "迎撃開始" : "次を呼ぶ"}
            </span>
            {view.nextIn !== null && (
              <span className="flex items-center gap-1 text-xs font-bold tabular-nums">
                あと{view.nextIn}秒{view.early > 0 && ` ・ +${view.early}`}
                {view.early > 0 && <Boxes className="size-3" />}
              </span>
            )}
          </>
        ) : (
          "交戦中"
        )}
      </button>
    </div>
  );
}

// 砲台を選んでいるとき・空いた区画を選んでいるときの説明（次の波の予告の代わりに出す）
export function ChoiceNote({ view, clear, className }: Pick<Controls, "view" | "clear"> & { className?: string }) {
  const { choice } = view;
  return (
    <div
      className={cn(
        "flex h-16 items-center gap-2 bg-[#1b1a18]/90 pl-3 text-[#ded7c8] ring-1 ring-[#e0671c] landscape:h-auto landscape:min-h-24",
        className,
      )}
    >
      <span className="min-w-0 flex-1 text-xs leading-snug">
        {choice ? (
          <>
            <strong className="block text-sm text-[#ffe9d6]">{TOWERS[choice].name}</strong>
            {TOWERS[choice].text}
          </>
        ) : (
          <strong className="text-sm">この区画に置く砲台を選んでください</strong>
        )}
      </span>
      <button
        type="button"
        onClick={clear}
        aria-label="選ぶのをやめる"
        className={cn(PLAIN, ACTION, "size-11 shrink-0 self-stretch bg-transparent ring-0 landscape:self-center")}
      >
        <X className="size-5" />
      </button>
    </div>
  );
}

// これより動いたら、押したのではなく運び始めたとみなす（px）
const DRAG_START = 8;

type CardProps = {
  kind: TowerKind;
  // 砲台が多いときの、低いカード
  compact: boolean;
  boardRef: RefObject<HTMLElement | null>;
  floatRef: RefObject<HTMLElement | null>;
} & Pick<Controls, "view" | "choose" | "carry" | "drop">;

// 砲台のカード。マップへドラッグして置く。押すだけなら、置ける区画が光る
function TowerCard({ kind, compact, boardRef, floatRef, view, choose, carry, drop }: CardProps) {
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  // 運んだあとに届く click で、選びなおさないようにする
  const carried = useRef(false);
  const { name, cost } = TOWERS[kind];
  const { choice, gold } = view;
  const enough = gold >= cost;

  const handleMove = (event: PointerEvent<HTMLButtonElement>) => {
    const from = start.current;
    const board = boardRef.current;
    if (!from || !board) return;
    if (!from.moved && Math.hypot(event.clientX - from.x, event.clientY - from.y) < DRAG_START) return;
    from.moved = carried.current = true;
    const rect = board.getBoundingClientRect();
    carry(kind, event.clientX - rect.left, event.clientY - rect.top, event.pointerType === "mouse");
    if (floatRef.current) {
      floatRef.current.style.transform = `translate(${event.clientX - rect.left}px, ${event.clientY - rect.top}px)`;
    }
  };
  const finish = (place: boolean) => () => {
    if (start.current?.moved) drop(place);
    start.current = null;
  };

  return (
    <button
      type="button"
      data-testid="outpost-build"
      aria-label={`${name} ${cost}`}
      aria-pressed={choice === kind}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        carried.current = false;
        start.current = { x: event.clientX, y: event.clientY, moved: false };
      }}
      onPointerMove={handleMove}
      onPointerUp={finish(true)}
      onPointerCancel={finish(false)}
      onClick={() => {
        if (!carried.current) choose(kind);
        carried.current = false;
      }}
      onContextMenu={(event) => event.preventDefault()}
      className={cn(
        choice === kind ? CHOSEN : PLAIN,
        ACTION,
        "h-full min-w-0 touch-none flex-col leading-tight [-webkit-touch-callout:none]",
        compact
          ? "gap-0.5 text-[11px] landscape:h-[4.5rem] landscape:text-xs landscape:short:h-11 landscape:short:text-[11px]"
          : "text-xs landscape:h-24 landscape:short:h-[68px]",
      )}
    >
      {compact ? (
        <>
          <span className={cn("whitespace-nowrap", !enough && "text-[#a59c8b]")}>{name}</span>
          <span className="flex items-center gap-1 text-xs">
            <Sprite
              tower={kind}
              className={cn(
                "size-8 shrink-0 landscape:size-10 landscape:short:size-7",
                !enough && "opacity-45 grayscale",
              )}
            />
            <Price value={cost} enough={enough} />
          </span>
        </>
      ) : (
        <>
          <Sprite
            tower={kind}
            className={cn(
              "size-11 shrink-0 landscape:size-12 landscape:short:size-9",
              !enough && "opacity-45 grayscale",
            )}
          />
          <span className={cn(!enough && "text-[#a59c8b]")}>{name}</span>
          <Price value={cost} enough={enough} />
        </>
      )}
    </button>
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
      data-testid="outpost-upgrade"
      disabled={gold < cost}
      onClick={onClick}
      className={cn(
        PLAIN,
        ACTION,
        "min-w-0 flex-1 flex-col gap-0.5 px-1.5 py-1 not-disabled:ring-2 not-disabled:ring-[#e0671c]",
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

// 強くすると、何がどう変わるか
function growthText(now: TowerStats, next: TowerStats) {
  const percent = (value = 0) => `${Math.round(value * 100)}%`;
  if (next.boost) return `まわりの攻撃力 +${percent(now.boost)}→+${percent(next.boost)}`;
  const power = next.burn ? `炎 ${now.burn}→${next.burn}/秒` : `攻撃 ${now.damage}→${next.damage}`;
  return `${power} ・ 射程 ${now.range}→${next.range}`;
}

// 建てた砲台を選んだとき: 強くする・進化させる・狙いを変える・売る
function TowerMenu({
  view,
  strengthen,
  sellTower,
  switchAim,
  clear,
}: Pick<Controls, "view" | "strengthen" | "sellTower" | "switchAim" | "clear">) {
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
        <span className="min-w-0 flex-1 truncate text-sm font-extrabold text-[#f3ede0] landscape:basis-[70%] landscape:short:basis-[55%]">
          {towerName(kind, branch)}
          {!branch && <span className="ml-1 text-xs text-[#b3aa99]">Lv.{level}</span>}
        </span>
        <button
          type="button"
          onClick={switchAim}
          aria-label={`狙う敵: ${aim === "first" ? "先頭" : "強敵"}。押すと変わる`}
          className={cn(PLAIN, ACTION, "h-7 gap-1 px-2 text-xs landscape:h-9 landscape:flex-1")}
        >
          <Crosshair className="size-3.5" />
          {aim === "first" ? "先頭" : "強敵"}
        </button>
        <button
          type="button"
          data-testid="outpost-sell"
          onClick={sellTower}
          aria-label={`売る ${price}`}
          className={cn(PLAIN, ACTION, "h-7 gap-1 px-2 text-xs whitespace-nowrap landscape:h-9 landscape:flex-1")}
        >
          <Undo2 className="size-3.5" />売 +{price}
        </button>
        <button
          type="button"
          onClick={clear}
          aria-label="砲台の一覧へ戻る"
          className={cn(PLAIN, ACTION, "h-7 w-9 landscape:h-9")}
        >
          <X className="size-4" />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 gap-1.5 landscape:flex-none landscape:flex-col">
        {cost === null ? (
          <span
            className={cn(
              ACCENT,
              "flex flex-1 items-center justify-center bg-[#1b1a18] px-2 text-xs font-bold landscape:py-3",
            )}
          >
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
            text={growthText(now, next)}
            cost={cost}
            gold={gold}
            onClick={() => strengthen(null)}
          />
        ) : (
          (["a", "b"] as const).map((key) => (
            <UpgradeButton
              key={key}
              title={type.evolutions[key].name}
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

type BattlePanelProps = Pick<CardProps, "boardRef" | "floatRef"> & { stage: Stage; controls: Controls };

// 砲台のカード。建てた砲台を選んでいるあいだは、その砲台の強化に替わる
export function BattlePanel({ stage, controls, boardRef, floatRef }: BattlePanelProps) {
  const count = stage.towers.length;
  const compact = count > 4;
  return (
    <div className={cn(PLATE, compact ? "h-[126px]" : "h-[100px]", "p-1.5 landscape:h-auto landscape:shrink-0")}>
      {controls.view.tower ? (
        <TowerMenu {...controls} />
      ) : (
        <div
          className={cn(
            "grid h-full gap-1.5 landscape:h-auto landscape:grid-cols-2",
            !compact ? "grid-cols-4" : count > 6 ? "grid-cols-4 grid-rows-2" : "grid-cols-3 grid-rows-2",
            count === 2 && "grid-cols-2",
            count === 3 && "grid-cols-3",
            "landscape:grid-rows-none",
          )}
        >
          {stage.towers.map((kind) => (
            <TowerCard key={kind} kind={kind} compact={compact} boardRef={boardRef} floatRef={floatRef} {...controls} />
          ))}
        </div>
      )}
    </div>
  );
}
