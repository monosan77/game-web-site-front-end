import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { getAudioContext, primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  BAD_WINDOW,
  BONUS_DISH_CAP,
  BARS_PER_STEP,
  FLASH_MS,
  GAME_OVER_DELAY_MS,
  GREAT_POINTS,
  LEAD_BEATS,
  LIVES,
  PERFECT_POINTS,
  SHEET_MARGIN_BEATS,
  STEPS_PER_DISH,
} from "@/app/play/[slug]/_games/oryouriRhythm/constants";
import {
  bpmFor,
  createStep,
  judgementPoints,
  judgementValue,
  mashResult,
  mashTapPoints,
  rate,
  recipeFor,
  type CookNote,
  type Recipe,
  type StepKind,
} from "@/app/play/[slug]/_games/oryouriRhythm/logic";
import {
  createKitchen,
  createKitchenSong,
  scheduleKitchen,
  scheduleResult,
  type Kitchen,
  type KitchenSong,
} from "@/app/play/[slug]/_games/oryouriRhythm/kitchen";
import {
  barSeconds,
  contextTimeAt,
  GREAT_WINDOW,
  heardTime,
  judge,
  type Judgement,
} from "@/app/play/[slug]/_games/rhythm/clock";
import { SLOTS } from "@/app/play/[slug]/_games/rhythm/pattern";
import { useRhythmOffset } from "@/app/play/[slug]/_games/rhythm/useRhythmOffset";

// ready: 始める前 / calibrate: タイミング合わせ / playing: 営業中 / over: 閉店
export type OryouriPhase = "ready" | "calibrate" | "playing" | "over";
export type Hit = Judgement | "miss";
export type Counts = { perfect: number; great: number; miss: number };
export type DishResult = { id: number; dish: number; recipe: Recipe; rating: string; failed: boolean; bonus: number };

// 1つの音。長押しは hit（押す）と release（離す）の2つ、連打は回数（mashCount）を数えて終わりに hit を決める
type Item = {
  note: CookNote;
  start: number;
  end: number;
  hit: Hit | null;
  hitAt: number;
  release: Hit | null;
  releaseAt: number;
  mashCount: number;
  stopSizzle: ((at: number) => void) | null;
};

// 1小節。order: 注文（カウント） / cook: 調理 / serve: 完成
type Bar = {
  number: number;
  kind: "order" | "cook" | "serve";
  dish: number;
  step: number;
  start: number;
  length: number;
  items: Item[];
  scheduled: boolean;
  // 完成の小節: お皿を評価したか（2拍目の結果の音の少し前に評価する）
  evaluated: boolean;
};

type Dish = {
  index: number;
  recipe: Recipe;
  bpm: number;
  // できばえ（取れた判定の合計と、判定の数）
  value: number;
  count: number;
  evaluated: boolean;
  failed: boolean;
};

// 画面に出す輪（target が合図の時刻。progress は 0: 出たばかり〜1: 合図）
export type Ring = {
  key: string;
  type: "press" | "release";
  // その音の作業（輪の色）
  kind: StepKind;
  progress: number;
  state: "ahead" | Hit;
  age: number;
};
// レシピ譜（今の作業の2小節）の音。from・to は 0〜1
export type SheetNote = {
  key: string;
  kind: CookNote["kind"];
  // その音の作業（色）
  step: StepKind;
  from: number;
  to: number;
  state: "ahead" | Hit;
};

export type OryouriView = {
  stage: "order" | "cook" | "serve";
  dish: number;
  recipe: Recipe;
  bpm: number;
  step: number;
  stepKind: StepKind;
  // 今の小節の中の位置（0〜1）と、拍の頭からの経過（0〜1）
  position: number;
  beatPhase: number;
  // レシピ譜と、その上の今の位置（0〜1）
  sheet: SheetNote[];
  playhead: number;
  // レシピ譜の左右の余白の幅（0〜1。レシピ譜全体に対して）
  margin: number;
  rings: Ring[];
  // 長押し中（0〜1: 離すまでの進み）
  holding: number | null;
  // 連打中
  mash: { count: number; target: number; left: number } | null;
  // 画面の確認（Playwright）のための値
  bar: number;
  barMs: number;
  pattern: CookNote[];
};

const FIRST_RECIPE = recipeFor(0, null);
const EMPTY_VIEW: OryouriView = {
  stage: "order",
  dish: 0,
  recipe: FIRST_RECIPE,
  bpm: bpmFor(0),
  step: -1,
  stepKind: FIRST_RECIPE.steps[0],
  position: 0,
  beatPhase: 0,
  sheet: [],
  playhead: 0,
  margin: SHEET_MARGIN_BEATS / (BARS_PER_STEP * 4 + SHEET_MARGIN_BEATS * 2),
  rings: [],
  holding: null,
  mash: null,
  bar: -1,
  barMs: barSeconds(bpmFor(0)) * 1000,
  pattern: [],
};

type Run = {
  ctx: AudioContext;
  kitchen: Kitchen;
  song: KitchenSong;
  bars: Bar[];
  dishes: Dish[];
  failures: number;
  served: number;
  counts: Counts;
  ratings: Record<string, number>;
  score: number;
  holding: Item | null;
  closeAt: number | null;
  overAt: number | null;
};

const slotTime = (bar: Bar, slot: number) => bar.start + (slot / SLOTS) * bar.length;

// dish 番目の料理の小節（注文1・調理8・完成1）を start から並べる
function addDish(run: Run, start: number) {
  const index = run.dishes.length;
  const recipe = recipeFor(index, run.dishes[index - 1]?.recipe ?? null);
  const bpm = bpmFor(index);
  const length = barSeconds(bpm);
  run.dishes.push({ index, recipe, bpm, value: 0, count: 0, evaluated: false, failed: false });
  let number = run.bars.length;
  let at = start;
  const push = (kind: Bar["kind"], step: number, notes: CookNote[]) => {
    const bar: Bar = {
      number,
      kind,
      dish: index,
      step,
      start: at,
      length,
      items: [],
      scheduled: false,
      evaluated: false,
    };
    bar.items = notes.map((note) => ({
      note,
      start: slotTime(bar, note.slot),
      end: note.kind === "tap" ? slotTime(bar, note.slot) : slotTime(bar, note.end),
      hit: null,
      hitAt: 0,
      release: null,
      releaseAt: 0,
      mashCount: 0,
      stopSizzle: null,
    }));
    run.bars.push(bar);
    number += 1;
    at += length;
  };
  push("order", -1, []);
  recipe.steps.slice(0, STEPS_PER_DISH).forEach((kind, step) => {
    for (const notes of createStep(kind, index)) push("cook", step, notes);
  });
  push("serve", -1, []);
}

export function useOryouriRhythm({ onScoreChange, onGameOver, paused }: GameProps) {
  const [phase, setPhase] = useState<OryouriPhase>("ready");
  const phaseRef = useRef<OryouriPhase>("ready");
  const [view, setView] = useState<OryouriView>(EMPTY_VIEW);
  const [score, setScore] = useState(0);
  const [failures, setFailures] = useState(0);
  const [served, setServed] = useState(0);
  const [dishResult, setDishResult] = useState<DishResult | null>(null);
  const [result, setResult] = useState<{ served: number; counts: Counts; ratings: Record<string, number> } | null>(
    null,
  );
  const [judgement, setJudgement] = useState<{ id: number; hit: Hit } | null>(null);
  const [pressed, setPressed] = useState<number | null>(null);
  const [offset, setOffset] = useRhythmOffset();
  const [unavailable, setUnavailable] = useState(false);

  const runRef = useRef<Run | null>(null);
  const idRef = useRef(0);
  const offsetRef = useRef(offset);
  const pausedRef = useRef(paused);
  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    offsetRef.current = offset;
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [offset, onScoreChange, onGameOver]);

  const changePhase = useCallback((next: OryouriPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const showJudgement = useCallback((hit: Hit) => {
    const next = { id: ++idRef.current, hit };
    setJudgement(next);
    window.setTimeout(() => setJudgement((current) => (current === next ? null : current)), 450);
  }, []);

  // 判定を1つ記録する（点・できばえ・数）
  const record = useCallback(
    (run: Run, dish: number, hit: Hit, points = judgementPoints(hit)) => {
      const target = run.dishes[dish];
      target.value += judgementValue(hit);
      target.count += 1;
      run.counts[hit] += 1;
      if (points > 0) {
        run.score += points;
        setScore(run.score);
        callbacksRef.current.onScoreChange(run.score);
      }
      showJudgement(hit);
    },
    [showJudgement],
  );

  // 一時停止の間は音の時計ごと止める（予約した音も止まり、再開すると続きから鳴る）
  useEffect(() => {
    pausedRef.current = paused;
    const run = runRef.current;
    if (!run || phaseRef.current !== "playing") return;
    void (paused ? run.ctx.suspend() : run.ctx.resume());
  }, [paused]);

  // 作り直したときは、予約した音を止める
  useEffect(
    () => () => {
      const run = runRef.current;
      if (!run) return;
      run.holding?.stopSizzle?.(run.ctx.currentTime);
      run.kitchen.dispose();
      if (run.ctx.state === "suspended") void run.ctx.resume();
    },
    [],
  );

  const start = useCallback(() => {
    if (phaseRef.current !== "ready") return;
    const ctx = primeAudio() ?? getAudioContext();
    if (!ctx) {
      setUnavailable(true);
      return;
    }
    void ctx.resume();
    const run: Run = {
      ctx,
      kitchen: createKitchen(ctx),
      song: createKitchenSong(),
      bars: [],
      dishes: [],
      failures: 0,
      served: 0,
      counts: { perfect: 0, great: 0, miss: 0 },
      ratings: {},
      score: 0,
      holding: null,
      closeAt: null,
      overAt: null,
    };
    addDish(run, ctx.currentTime + 0.3);
    runRef.current = run;
    setFailures(0);
    setServed(0);
    changePhase("playing");
  }, [changePhase]);

  // お皿の評価（完成の小節の2拍目の少し前）。失敗が LIVES 回になったら閉店
  const evaluate = useCallback((run: Run, bar: Bar) => {
    const dish = run.dishes[bar.dish];
    dish.evaluated = true;
    const rating = rate(dish.count === 0 ? 1 : dish.value / dish.count);
    dish.failed = rating.failed;
    run.ratings[rating.name] = (run.ratings[rating.name] ?? 0) + 1;
    const bonus = rating.bonus * Math.min(BONUS_DISH_CAP, dish.index + 1);
    if (rating.failed) {
      run.failures += 1;
      setFailures(run.failures);
    } else {
      run.served += 1;
      setServed(run.served);
    }
    if (bonus > 0) {
      run.score += bonus;
      setScore(run.score);
      callbacksRef.current.onScoreChange(run.score);
    }
    const value: DishResult = {
      id: ++idRef.current,
      dish: dish.index,
      recipe: dish.recipe,
      rating: rating.name,
      failed: rating.failed,
      bonus,
    };
    setDishResult(value);
    window.setTimeout(() => setDishResult((current) => (current === value ? null : current)), 2200);
    if (run.failures >= LIVES) run.closeAt = bar.start + bar.length;
    else addDish(run, bar.start + bar.length);
  }, []);

  // 音の予約・逃した音・お皿の評価・閉店・画面の更新
  useEffect(() => {
    if (phase !== "playing" && phase !== "over") return;
    let frame = 0;
    let gameOverSent = false;
    const loop = () => {
      frame = requestAnimationFrame(loop);
      const run = runRef.current;
      if (!run || pausedRef.current) return;
      const { ctx, kitchen, song, bars } = run;
      const now = heardTime(ctx);
      // 判定の時刻（押した時刻からタイミング合わせの分を引くので、逃したかどうかも同じ分だけずらして見る）
      const judgeNow = now - offsetRef.current / 1000;

      if (phaseRef.current === "playing") {
        for (let i = 0; i < bars.length; i++) {
          const bar = bars[i];
          if (bar.scheduled || bar.start > ctx.currentTime + 0.45) continue;
          bar.scheduled = true;
          scheduleKitchen(
            kitchen,
            song,
            bar.number,
            bar.start,
            run.dishes[bar.dish].bpm,
            bar.kind === "order" ? "order" : "cook",
          );
        }
        // お皿の評価と結果の音（最後の音を押し終わってから。2拍目に「チーン」）
        for (const bar of bars) {
          const resultAt = bar.start + bar.length / 4;
          if (bar.kind !== "serve" || bar.evaluated || resultAt > ctx.currentTime + 0.45) continue;
          bar.evaluated = true;
          evaluate(run, bar);
          const dish = run.dishes[bar.dish];
          scheduleResult(kitchen, resultAt, dish.bpm, !dish.failed);
          if (run.closeAt !== null) scheduleKitchen(kitchen, song, bar.number + 1, run.closeAt, dish.bpm, "close");
        }

        // 逃した音・焦げた（離しそこねた）長押し・連打の終わり
        for (const bar of bars) {
          if (bar.kind !== "cook" || bar.start > judgeNow || bar.start + bar.length < judgeNow - 2) continue;
          for (const item of bar.items) {
            if (item.note.kind === "mash") {
              if (item.hit === null && judgeNow > item.end) {
                item.hit = mashResult(item.mashCount, item.note.target);
                item.hitAt = now;
                const bonus = item.hit === "perfect" ? PERFECT_POINTS : item.hit === "great" ? GREAT_POINTS : 0;
                record(run, bar.dish, item.hit, bonus);
              }
              continue;
            }
            if (item.hit === null && judgeNow > item.start + GREAT_WINDOW) {
              item.hit = "miss";
              item.hitAt = now;
              record(run, bar.dish, "miss");
              if (item.note.kind === "hold") {
                item.release = "miss";
                item.releaseAt = now;
                run.dishes[bar.dish].count += 1;
              }
            }
            if (
              item.note.kind === "hold" &&
              item.release === null &&
              item.hit !== "miss" &&
              judgeNow > item.end + GREAT_WINDOW
            ) {
              // 押したまま離さなかった（焦げた）
              item.release = "miss";
              item.releaseAt = now;
              item.stopSizzle?.(ctx.currentTime);
              if (run.holding === item) run.holding = null;
              record(run, bar.dish, "miss");
            }
          }
        }

        if (run.closeAt !== null && now >= run.closeAt + 0.8) {
          run.overAt = performance.now();
          setResult({ served: run.served, counts: { ...run.counts }, ratings: { ...run.ratings } });
          changePhase("over");
        }
      } else if (run.overAt !== null && !gameOverSent && performance.now() - run.overAt >= GAME_OVER_DELAY_MS) {
        gameOverSent = true;
        callbacksRef.current.onGameOver(run.score);
      }

      setView(viewAt(run, now));
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [phase, changePhase, evaluate, record]);

  // ボタンを押した（timeStamp は押したときの event.timeStamp）
  const press = useCallback(
    (timeStamp: number) => {
      const run = runRef.current;
      if (!run || phaseRef.current !== "playing" || pausedRef.current || run.holding) return;
      const { ctx, kitchen, bars } = run;
      const time = contextTimeAt(ctx, timeStamp) - offsetRef.current / 1000;
      const current = bars.find((bar) => time < bar.start + bar.length) ?? bars[bars.length - 1];
      setPressed(++idRef.current);

      // 連打の間は回数を数える
      const mash = bars
        .flatMap((bar) => (bar.start > time + 1 || bar.start + bar.length < time - 1 ? [] : bar.items))
        .find(
          (item) =>
            item.note.kind === "mash" && item.hit === null && time >= item.start - GREAT_WINDOW && time <= item.end,
        );
      if (mash && mash.note.kind === "mash") {
        mash.mashCount += 1;
        kitchen.whisk(ctx.currentTime);
        const points = mashTapPoints(mash.mashCount, mash.note.target);
        if (points > 0) {
          run.score += points;
          setScore(run.score);
          callbacksRef.current.onScoreChange(run.score);
        }
        return;
      }

      // いちばん近い、まだ押していない音（長押しは押す時刻）
      let best: { bar: Bar; item: Item; diff: number } | null = null;
      for (const bar of bars) {
        if (bar.kind !== "cook" || bar.start > time + 1 || bar.start + bar.length < time - 1) continue;
        for (const item of bar.items) {
          if (item.note.kind === "mash" || item.hit !== null) continue;
          const diff = time - item.start;
          if (!best || Math.abs(diff) < Math.abs(best.diff)) best = { bar, item, diff };
        }
      }
      const found = best as { bar: Bar; item: Item; diff: number } | null;
      const soundKind = current.kind === "cook" ? run.dishes[current.dish].recipe.steps[current.step] : "cut";

      if (!found || Math.abs(found.diff) > BAD_WINDOW) {
        // 音のないところで押した（でたらめな連打で点が取れないよう、できばえが下がる）
        kitchen.hit(soundKind, ctx.currentTime);
        if (current.kind === "cook") {
          run.dishes[current.dish].count += 1;
          run.counts.miss += 1;
          showJudgement("miss");
        }
        return;
      }
      const { bar, item } = found;
      const hit = judge(found.diff) ?? "miss";
      item.hit = hit;
      item.hitAt = heardTime(ctx);
      const kind = run.dishes[bar.dish].recipe.steps[bar.step];
      if (item.note.kind === "hold") {
        if (hit === "miss") {
          item.release = "miss";
          item.releaseAt = item.hitAt;
          run.dishes[bar.dish].count += 1;
          kitchen.hit(kind, ctx.currentTime);
        } else {
          item.stopSizzle = kitchen.sizzle(ctx.currentTime);
          run.holding = item;
        }
      } else {
        kitchen.hit(kind, ctx.currentTime);
      }
      record(run, bar.dish, hit);
    },
    [record, showJudgement],
  );

  // ボタンを離した（長押しの「ポン」）
  const release = useCallback(
    (timeStamp: number) => {
      const run = runRef.current;
      if (!run || phaseRef.current !== "playing" || !run.holding) return;
      const { ctx, kitchen } = run;
      const item = run.holding;
      run.holding = null;
      const time = contextTimeAt(ctx, timeStamp) - offsetRef.current / 1000;
      const hit = judge(time - item.end) ?? "miss";
      item.release = hit;
      item.releaseAt = heardTime(ctx);
      item.stopSizzle?.(ctx.currentTime);
      if (hit !== "miss") kitchen.pop(ctx.currentTime);
      const bar = run.bars.find((b) => b.items.includes(item));
      if (bar) record(run, bar.dish, hit);
    },
    [record],
  );

  // タイミング合わせを開く・閉じる（始める前だけ）
  const openCalibration = useCallback(() => {
    if (phaseRef.current === "ready") changePhase("calibrate");
  }, [changePhase]);
  const closeCalibration = useCallback(() => {
    if (phaseRef.current === "calibrate") changePhase("ready");
  }, [changePhase]);

  return {
    phase,
    view,
    score,
    failures,
    served,
    dishResult,
    result,
    judgement,
    pressed,
    offset,
    setOffset,
    unavailable,
    start,
    press,
    release,
    openCalibration,
    closeCalibration,
  };
}

// 今の時刻の画面の状態
function viewAt(run: Run, now: number): OryouriView {
  const { bars } = run;
  const current = bars.find((bar) => now < bar.start + bar.length) ?? bars[bars.length - 1];
  const dish = run.dishes[current.dish];
  const position = Math.max(0, Math.min(1, (now - current.start) / current.length));
  const lead = (current.length / 4) * LEAD_BEATS;
  const flash = FLASH_MS / 1000;

  // 今の作業（注文の間は最初の作業、完成の間は最後の作業）
  const step = current.kind === "cook" ? current.step : current.kind === "order" ? 0 : STEPS_PER_DISH - 1;
  const { sheet, playhead, margin } = sheetAt(run, now);

  const rings: Ring[] = [];
  let holding: number | null = null;
  let mash: OryouriView["mash"] = null;
  for (const bar of bars) {
    if (bar.kind !== "cook" || bar.start > now + lead || bar.start + bar.length < now - 2) continue;
    const kind = run.dishes[bar.dish].recipe.steps[bar.step];
    bar.items.forEach((item, i) => {
      const key = `${bar.number}-${i}`;
      if (item.note.kind === "mash") {
        if (now >= item.start - lead && now <= item.end && item.hit === null) {
          mash = {
            count: item.mashCount,
            target: item.note.target,
            left: Math.max(0, Math.min(1, (item.end - now) / (item.end - item.start))),
          };
        }
        return;
      }
      const until = item.start - now;
      if (item.hit === null) {
        if (until <= lead) rings.push({ key, type: "press", kind, progress: 1 - until / lead, state: "ahead", age: 0 });
      } else if (now - item.hitAt < flash) {
        rings.push({ key, type: "press", kind, progress: 1, state: item.hit, age: (now - item.hitAt) / flash });
      }
      if (item.note.kind === "hold" && item.hit !== null && item.hit !== "miss") {
        if (item.release === null) {
          holding = Math.max(0, Math.min(1, (now - item.start) / (item.end - item.start)));
          const untilEnd = item.end - now;
          if (untilEnd <= lead)
            rings.push({
              key: `${key}-r`,
              type: "release",
              kind,
              progress: 1 - untilEnd / lead,
              state: "ahead",
              age: 0,
            });
        } else if (now - item.releaseAt < flash) {
          rings.push({
            key: `${key}-r`,
            type: "release",
            kind,
            progress: 1,
            state: item.release,
            age: (now - item.releaseAt) / flash,
          });
        }
      }
    });
  }

  return {
    stage: current.kind,
    dish: current.dish,
    recipe: dish.recipe,
    bpm: dish.bpm,
    step,
    stepKind: dish.recipe.steps[step],
    position,
    beatPhase: (position * 4) % 1,
    sheet,
    playhead,
    margin,
    rings,
    holding,
    mash,
    bar: current.number,
    barMs: current.length * 1000,
    pattern: current.items.map((item) => item.note),
  };
}

// レシピ譜。今の作業の2小節に、左右 SHEET_MARGIN_BEATS 拍の余白を足して出す。
// 作業が終わる SHEET_MARGIN_BEATS 拍前に次の作業へめくるので、次の作業の音は右の余白に先に出て、
// めくったあとも今たたいている残りの音は左の余白に見える（線が急に出てこない）
function sheetAt(run: Run, now: number): { sheet: SheetNote[]; playhead: number; margin: number } {
  const pages = run.bars.filter((bar) => bar.kind === "cook" && isFirstOfStep(run, bar));
  const marginOf = (bar: Bar) => (bar.length / 4) * SHEET_MARGIN_BEATS;
  // 余白の分だけ早くめくる。まだどれも始まっていなければ、最初の作業
  let page = pages[0];
  for (const candidate of pages) if (candidate.start - marginOf(candidate) <= now) page = candidate;
  const beats = BARS_PER_STEP * 4 + SHEET_MARGIN_BEATS * 2;
  const margin = SHEET_MARGIN_BEATS / beats;
  if (!page) return { sheet: [], playhead: 0, margin };
  const windowStart = page.start - marginOf(page);
  const windowLength = (page.length / 4) * beats;
  const windowEnd = windowStart + windowLength;
  const sheet: SheetNote[] = [];
  for (const bar of run.bars) {
    if (bar.kind !== "cook" || bar.start > windowEnd || bar.start + bar.length < windowStart) continue;
    const kind = run.dishes[bar.dish].recipe.steps[bar.step];
    bar.items.forEach((item, i) => {
      if (item.end < windowStart || item.start > windowEnd) return;
      sheet.push({
        key: `${bar.number}-${i}`,
        kind: item.note.kind,
        step: kind,
        from: Math.max(0, (item.start - windowStart) / windowLength),
        to: Math.min(1, (item.end - windowStart) / windowLength),
        state: item.hit === null ? "ahead" : item.note.kind === "hold" && item.release ? item.release : item.hit,
      });
    });
  }
  return { sheet, playhead: Math.max(0, Math.min(1, (now - windowStart) / windowLength)), margin };
}

// 作業の最初の小節か
function isFirstOfStep(run: Run, bar: Bar): boolean {
  const before = run.bars[bar.number - 1];
  return !before || before.kind !== "cook" || before.step !== bar.step || before.dish !== bar.dish;
}
