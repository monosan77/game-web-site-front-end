"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, Flag, Lock, RotateCcw, Star, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { useStoredState } from "@/app/play/[slug]/_hooks/useStoredState";
import {
  AREA_THEMES,
  CHALLENGE_START_SPARE,
  GAME_OVER_DELAY_MS,
  NEXT_HOLE_DELAY_MS,
  type AreaId,
} from "@/app/play/[slug]/_games/miniGolf/constants";
import { HOLES, type Hole } from "@/app/play/[slug]/_games/miniGolf/holes";
import {
  createChallenge,
  finishBonus,
  finishHole,
  scoreName,
  starsFor,
  type Challenge,
} from "@/app/play/[slug]/_games/miniGolf/logic";
import { playOut } from "@/app/play/[slug]/_games/miniGolf/sounds";
import { useHolePlay } from "@/app/play/[slug]/_games/miniGolf/useHolePlay";

// このブラウザに覚えておく、ホールごとの一番良い★（0 は未クリア）と、チャレンジで一番進んだホール数
const STARS_KEY = "playhub:mini-golf:stars";
const BEST_HOLES_KEY = "playhub:mini-golf:challenge-best";

type Screen = { kind: "menu" } | { kind: "select" } | { kind: "stage"; index: number } | { kind: "challenge" };

// 縦長の台が画面の高さに収まるよう、幅を「画面の高さ − ヘッダー・上下の欄」の 2/3 までにする
const WIDTH_CLASS =
  "mx-auto flex w-full max-w-[max(240px,calc((100dvh_-_18rem)*0.667))] flex-col gap-2 max-sm:max-w-[max(240px,calc((100dvh_-_16rem)*0.667))] short:max-w-[max(240px,calc((100dvh_-_12rem)*0.667))]";

const AREAS = [...new Set(HOLES.map((hole) => hole.area))] as AreaId[];

// ホールの一覧のボタンの色（エリアごと）
const AREA_BUTTON_CLASS: Record<AreaId, string> = {
  grass: "border-emerald-300 bg-emerald-50 text-emerald-800 hover:border-emerald-500",
  desert: "border-amber-300 bg-amber-50 text-amber-800 hover:border-amber-500",
  ice: "border-sky-300 bg-sky-50 text-sky-800 hover:border-sky-500",
};

function StarRow({ count, className }: { count: number; className?: string }) {
  return (
    <span role="img" aria-label={`★${count}`} className={cn("inline-flex gap-0.5", className)}>
      {[1, 2, 3].map((i) => (
        <Star
          key={i}
          aria-hidden
          className={cn("size-3.5", i <= count ? "fill-amber-400 text-amber-400" : "text-slate-300")}
        />
      ))}
    </span>
  );
}

function ModeButton({
  icon,
  title,
  description,
  note,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  note: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-4 rounded-2xl border-2 border-border bg-card px-4 py-3 text-left transition-colors hover:border-primary/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
        {icon}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-base font-bold">{title}</span>
        <span className="text-xs text-muted-foreground">{description}</span>
        <span className="text-xs font-bold text-emerald-700">{note}</span>
      </span>
    </button>
  );
}

function Menu({
  totalStars,
  bestHoles,
  onStage,
  onChallenge,
}: {
  totalStars: number;
  bestHoles: number;
  onStage: () => void;
  onChallenge: () => void;
}) {
  return (
    <div className="flex w-full flex-col gap-3">
      <Text variant="subheading" as="h2" className="text-center">
        モードを選ぶ
      </Text>
      <ModeButton
        icon={<Flag className="size-6" />}
        title="ステージ"
        description="ホールを選んで、自分のペースでクリアしていく。少ない打数で★3つを目指そう"
        note={`★ ${totalStars} / ${HOLES.length * 3}`}
        onClick={onStage}
      />
      <ModeButton
        icon={<Trophy className="size-6" />}
        title="チャレンジ"
        description="1番ホールから順に、持ち打数がなくなるまでどこまで進めるか。ランキングに入ります"
        note={bestHoles > 0 ? `これまでの最高: ${bestHoles} ホール` : "まだ挑戦していません"}
        onClick={onChallenge}
      />
    </div>
  );
}

function HoleSelect({
  stars,
  onSelect,
  onBack,
}: {
  stars: number[];
  onSelect: (index: number) => void;
  onBack: () => void;
}) {
  // クリアしたホールの次まで開く
  const unlocked = (index: number) => index === 0 || (stars[index - 1] ?? 0) > 0;
  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ChevronLeft className="size-4" />
          モードを選ぶ
        </Button>
        <span className="flex items-center gap-1 text-sm font-bold">
          <Star className="size-4 fill-amber-400 text-amber-400" />
          {stars.reduce((sum, count) => sum + (count ?? 0), 0)} / {HOLES.length * 3}
        </span>
      </div>
      {AREAS.map((area) => (
        <section key={area} className="flex flex-col gap-2">
          <Text variant="label" tone="muted">
            {AREA_THEMES[area].name}
          </Text>
          <ul className="grid grid-cols-5 gap-2">
            {HOLES.map((hole, index) =>
              hole.area !== area ? null : (
                <li key={index}>
                  <button
                    type="button"
                    disabled={!unlocked(index)}
                    onClick={() => onSelect(index)}
                    aria-label={unlocked(index) ? `ホール ${index + 1}` : `ホール ${index + 1}（まだ開いていません）`}
                    className={cn(
                      "flex aspect-square w-full flex-col items-center justify-center gap-0.5 rounded-xl border-2 text-lg font-extrabold transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                      unlocked(index) ? AREA_BUTTON_CLASS[area] : "border-border bg-muted text-muted-foreground",
                    )}
                  >
                    {unlocked(index) ? index + 1 : <Lock className="size-4" />}
                    {unlocked(index) && <StarRow count={stars[index] ?? 0} className="[&_svg]:size-2.5" />}
                  </button>
                </li>
              ),
            )}
          </ul>
        </section>
      ))}
      <Text variant="label" tone="muted" className="text-center font-normal">
        進み具合は、このブラウザに保存されます
      </Text>
    </div>
  );
}

// 1つのホールの画面（上の欄・台・下の欄）。ホールを最初からにするときは key を変えて作り直す
function HoleBoard({
  hole,
  number,
  onStop,
  onSunk,
  enabled,
  info,
  footer,
  overlay,
}: {
  hole: Hole;
  number: number;
  onStop?: (strokes: number) => void;
  onSunk?: (strokes: number) => void;
  enabled: boolean;
  info?: ReactNode;
  footer?: ReactNode;
  overlay?: ReactNode;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { hud, pointerHandlers } = useHolePlay(canvasRef, hole, { onStop, onSunk }, { enabled, showHint: number <= 2 });
  return (
    <div className={WIDTH_CLASS}>
      <div className="flex items-center justify-between gap-2 text-sm font-bold">
        <span className="flex items-baseline gap-2">
          <span className="text-lg font-extrabold">HOLE {number}</span>
          <span className="text-xs text-muted-foreground">PAR {hole.par}</span>
        </span>
        <span className="flex items-baseline gap-3">
          <span className="flex items-baseline gap-1">
            <span className="text-xs text-muted-foreground">打数</span>
            <span className="text-lg font-extrabold tabular-nums">{hud.strokes}</span>
          </span>
          {info}
        </span>
      </div>
      <div
        className="relative w-full touch-none overflow-hidden rounded-2xl p-1.5 select-none"
        style={{ backgroundColor: AREA_THEMES[hole.area].background }}
        {...pointerHandlers}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`ミニゴルフ ホール ${number}`}
          className="block aspect-[2/3] w-full rounded-xl"
        />
        {overlay}
      </div>
      {footer}
    </div>
  );
}

function ClearPanel({
  strokes,
  par,
  stars,
  hasNext,
  allCleared,
  onNext,
  onRetry,
  onList,
}: {
  strokes: number;
  par: number;
  stars: number;
  hasNext: boolean;
  // すべてのホールをクリアした（最後のホールを入れたとき）
  allCleared: boolean;
  onNext: () => void;
  onRetry: () => void;
  onList: () => void;
}) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-slate-900/45 p-4">
      <div className="flex w-full max-w-64 flex-col items-center gap-2 rounded-2xl bg-card p-4 text-center shadow-lg">
        <span className="text-xl font-extrabold">{scoreName(strokes, par)}</span>
        <StarRow count={stars} className="[&_svg]:size-7" />
        <span className="text-sm text-muted-foreground">
          {strokes} 打（PAR {par}）
        </span>
        {allCleared && <span className="text-sm font-bold text-emerald-700">全ホールクリア！ おめでとう</span>}
        <div className="mt-1 flex w-full flex-col gap-2">
          {hasNext && <Button onClick={onNext}>次のホールへ</Button>}
          <Button variant="outline" onClick={onRetry}>
            もう一度
          </Button>
          <Button variant="ghost" onClick={onList}>
            ホールの一覧へ
          </Button>
        </div>
      </div>
    </div>
  );
}

// ステージ（通常モード）: 1つのホールを遊び、クリアしたら★を保存する
function StagePlay({
  index,
  stars,
  onClear,
  onSelect,
  onList,
}: {
  index: number;
  stars: number[];
  onClear: (index: number, stars: number) => void;
  onSelect: (index: number) => void;
  onList: () => void;
}) {
  const hole = HOLES[index];
  const [attempt, setAttempt] = useState(0);
  const [cleared, setCleared] = useState<{ strokes: number; stars: number } | null>(null);
  const timerRef = useRef(0);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const handleSunk = useCallback(
    (strokes: number) => {
      const count = starsFor(strokes, hole.par);
      onClear(index, count);
      timerRef.current = window.setTimeout(() => setCleared({ strokes, stars: count }), 900);
    },
    [hole.par, index, onClear],
  );

  function retry() {
    window.clearTimeout(timerRef.current);
    setCleared(null);
    setAttempt((value) => value + 1);
  }

  return (
    <HoleBoard
      hole={hole}
      key={attempt}
      number={index + 1}
      onSunk={handleSunk}
      enabled={cleared === null}
      info={<StarRow count={stars[index] ?? 0} />}
      overlay={
        cleared && (
          <ClearPanel
            strokes={cleared.strokes}
            par={hole.par}
            stars={cleared.stars}
            hasNext={index + 1 < HOLES.length}
            allCleared={index + 1 === HOLES.length}
            onNext={() => onSelect(index + 1)}
            onRetry={retry}
            onList={onList}
          />
        )
      }
      footer={
        <div className="flex justify-between">
          <Button variant="ghost" size="sm" onClick={onList}>
            <ChevronLeft className="size-4" />
            ホールの一覧
          </Button>
          <Button variant="ghost" size="sm" onClick={retry}>
            <RotateCcw className="size-4" />
            やり直す
          </Button>
        </div>
      }
    />
  );
}

// チャレンジ（ランキングモード）: 1番から順に。あと打てる数がなくなったら終わり
function ChallengePlay({
  onScoreChange,
  onGameOver,
  onProgress,
}: {
  onScoreChange: (score: number) => void;
  onGameOver: (score: number) => void;
  onProgress: (holesCleared: number) => void;
}) {
  const challengeRef = useRef<Challenge | null>(null);
  if (challengeRef.current === null) challengeRef.current = createChallenge();
  const [holeIndex, setHoleIndex] = useState(0);
  const [spare, setSpare] = useState(CHALLENGE_START_SPARE);
  const [strokes, setStrokes] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [ended, setEnded] = useState(false);
  const timerRef = useRef(0);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const hole = HOLES[holeIndex];
  const shotsLeft = spare + hole.par - strokes;

  const handleStop = useCallback(
    (taken: number) => {
      setStrokes(taken);
      const challenge = challengeRef.current!;
      if (challenge.spare + hole.par - taken > 0) return;
      // もう打てない
      setEnded(true);
      setMessage("打ち切り");
      playOut();
      const score = challenge.score;
      timerRef.current = window.setTimeout(() => onGameOver(score), GAME_OVER_DELAY_MS);
    },
    [hole.par, onGameOver],
  );

  const handleSunk = useCallback(
    (taken: number) => {
      setStrokes(taken);
      setEnded(true);
      const challenge = challengeRef.current!;
      const result = finishHole(challenge, taken, hole.par);
      onScoreChange(challenge.score);
      onProgress(challenge.holeIndex);
      const last = challenge.holeIndex >= HOLES.length;
      if (last) {
        const bonus = finishBonus(challenge);
        challenge.score += bonus;
        timerRef.current = window.setTimeout(() => {
          onScoreChange(challenge.score);
          setMessage(`全ホールクリア！ +${bonus}`);
          timerRef.current = window.setTimeout(() => onGameOver(challenge.score), GAME_OVER_DELAY_MS + 600);
        }, NEXT_HOLE_DELAY_MS);
        return;
      }
      setMessage(`+${result.points}`);
      timerRef.current = window.setTimeout(() => {
        setHoleIndex(challenge.holeIndex);
        setSpare(challenge.spare);
        setStrokes(0);
        setMessage(null);
        setEnded(false);
      }, NEXT_HOLE_DELAY_MS);
    },
    [hole.par, onGameOver, onProgress, onScoreChange],
  );

  return (
    <HoleBoard
      hole={hole}
      key={holeIndex}
      number={holeIndex + 1}
      onStop={handleStop}
      onSunk={handleSunk}
      enabled={!ended}
      info={
        <span className="flex items-baseline gap-1">
          <span className="text-xs text-muted-foreground">あと</span>
          <span
            className={cn(
              "text-lg font-extrabold tabular-nums",
              shotsLeft <= 1 ? "text-red-500" : shotsLeft <= 2 && "text-amber-500",
            )}
          >
            {Math.max(0, shotsLeft)}
          </span>
          <span className="text-xs text-muted-foreground">打</span>
        </span>
      }
      overlay={
        message && (
          <div className="pointer-events-none absolute inset-x-0 top-1/3 flex justify-center">
            <span className="rounded-full bg-slate-900/70 px-4 py-1.5 text-lg font-extrabold text-white">
              {message}
            </span>
          </div>
        )
      }
      footer={
        <Text variant="label" tone="muted" className="text-center font-normal">
          規定打数より少なく入れると、打てる数が増えます
        </Text>
      }
    />
  );
}

export function MiniGolfGame({ onScoreChange, onGameOver, onRankedChange }: GameProps) {
  const [screen, setScreen] = useState<Screen>({ kind: "menu" });
  const [stars, setStars] = useStoredState<number[]>(STARS_KEY, []);
  const [bestHoles, setBestHoles] = useStoredState<number>(BEST_HOLES_KEY, 0);
  const totalStars = stars.reduce((sum, count) => sum + (count ?? 0), 0);

  // ステージはランキングに入らない（外枠のスコア欄を隠す）
  useEffect(() => {
    onRankedChange(screen.kind !== "select" && screen.kind !== "stage");
  }, [screen.kind, onRankedChange]);

  const handleClear = useCallback(
    (index: number, count: number) => {
      setStars((prev) => {
        if ((prev[index] ?? 0) >= count) return prev;
        const next = [...prev];
        for (let i = 0; i < index; i++) next[i] = next[i] ?? 0;
        next[index] = count;
        return next;
      });
    },
    [setStars],
  );

  const handleProgress = useCallback(
    (holesCleared: number) => setBestHoles((prev) => Math.max(prev, holesCleared)),
    [setBestHoles],
  );

  switch (screen.kind) {
    case "menu":
      return (
        <div className="mx-auto w-full max-w-sm">
          <Menu
            totalStars={totalStars}
            bestHoles={bestHoles}
            onStage={() => setScreen({ kind: "select" })}
            onChallenge={() => setScreen({ kind: "challenge" })}
          />
        </div>
      );
    case "select":
      return (
        <div className="mx-auto w-full max-w-sm">
          <HoleSelect
            stars={stars}
            onSelect={(index) => setScreen({ kind: "stage", index })}
            onBack={() => setScreen({ kind: "menu" })}
          />
        </div>
      );
    case "stage":
      return (
        <StagePlay
          key={screen.index}
          index={screen.index}
          stars={stars}
          onClear={handleClear}
          onSelect={(index) => setScreen({ kind: "stage", index })}
          onList={() => setScreen({ kind: "select" })}
        />
      );
    case "challenge":
      return <ChallengePlay onScoreChange={onScoreChange} onGameOver={onGameOver} onProgress={handleProgress} />;
  }
}
