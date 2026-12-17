import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { getAudioContext, primeAudio } from "@/app/play/[slug]/_sound/audio";
import { FLASH_MS, GAME_OVER_DELAY_MS, LIVES, RECOVER_COMBO } from "@/app/play/[slug]/_games/mawaruRhythm/constants";
import {
  configFor,
  createPattern,
  levelFor,
  multiplierFor,
  notePoints,
  type LevelConfig,
} from "@/app/play/[slug]/_games/mawaruRhythm/logic";
import {
  barSeconds,
  contextTimeAt,
  GREAT_WINDOW,
  heardTime,
  judge,
  type Judgement,
} from "@/app/play/[slug]/_games/rhythm/clock";
import { createSong, scheduleBar, type Song } from "@/app/play/[slug]/_games/rhythm/music";
import { SLOTS, type Note, type Pad } from "@/app/play/[slug]/_games/rhythm/pattern";
import { createSynth, type Synth } from "@/app/play/[slug]/_games/rhythm/synth";
import { useRhythmOffset } from "@/app/play/[slug]/_games/rhythm/useRhythmOffset";

// ready: 始める前 / calibrate: タイミング合わせ / playing: 遊んでいる / over: 終わり
export type MawaruPhase = "ready" | "calibrate" | "playing" | "over";
export type Hit = Judgement | "miss";
export type PadPopup = { id: number; pad: Pad; hit: Hit };
export type Popup = { id: number; text: string };

// 1周（1小節）。count はテンポを知らせるカウントの周（印はない）
type Bar = {
  index: number;
  level: number;
  config: LevelConfig;
  count: boolean;
  start: number;
  length: number;
  pattern: Note[];
  hits: (Hit | null)[];
  // 判定した時刻（光らせる演出）
  hitAt: number[];
  scheduled: boolean;
  // レベルが上がった最初の周（カウントがあればカウント）で「レベル N！」を出す
  announce: boolean;
};

// 盤に描く印。ahead: これから来る / 判定済みは結果
export type Mark = {
  key: string;
  slot: number;
  pad: Pad;
  state: "ahead" | Hit;
  // はっきり見える度合い（0〜1）。たたくまでの時間が短いほど濃くなり、半周前からはずっと 1
  presence: number;
  // 針が近づいた度合い（0〜1。最後の1拍で 0 から 1 になる）
  approach: number;
  // 判定してからの経過（0〜1）
  age: number;
};

export type MawaruView = {
  count: boolean;
  // 今の周の中の位置（0〜1。針の角度）と、拍の頭からの経過（0〜1）
  position: number;
  beatPhase: number;
  level: number;
  pads: 1 | 2;
  marks: Mark[];
  // 画面の確認（Playwright）のための値
  bar: number;
  barMs: number;
  pattern: Note[];
};

const EMPTY_VIEW: MawaruView = {
  count: true,
  position: 0,
  beatPhase: 0,
  level: 1,
  pads: 1,
  marks: [],
  bar: -1,
  barMs: 0,
  pattern: [],
};

type Run = {
  ctx: AudioContext;
  synth: Synth;
  song: Song;
  bars: Bar[];
  score: number;
  lives: number;
  combo: number;
  maxCombo: number;
  overAt: number | null;
};

export function useMawaruRhythm({ onScoreChange, onGameOver, paused }: GameProps) {
  const [phase, setPhase] = useState<MawaruPhase>("ready");
  const phaseRef = useRef<MawaruPhase>("ready");
  const [view, setView] = useState<MawaruView>(EMPTY_VIEW);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [judgement, setJudgement] = useState<{ id: number; hit: Hit } | null>(null);
  const [popup, setPopup] = useState<Popup | null>(null);
  const [padPopups, setPadPopups] = useState<PadPopup[]>([]);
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

  const changePhase = useCallback((next: MawaruPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const showPopup = useCallback((text: string) => {
    const next = { id: ++idRef.current, text };
    setPopup(next);
    window.setTimeout(() => setPopup((current) => (current === next ? null : current)), 1400);
  }, []);

  const showJudgement = useCallback((hit: Hit) => {
    const next = { id: ++idRef.current, hit };
    setJudgement(next);
    window.setTimeout(() => setJudgement((current) => (current === next ? null : current)), 600);
  }, []);

  // コンボ・ライフを画面に伝える
  const sync = useCallback((run: Run) => {
    setCombo(run.combo);
    setMaxCombo(run.maxCombo);
    setLives(run.lives);
  }, []);

  // 印を逃した・空振りした（コンボが切れる。逃したときはライフも減る）
  const breakCombo = useCallback(
    (run: Run, loseLife: boolean) => {
      if (run.overAt !== null) return;
      run.combo = 0;
      if (loseLife) run.lives -= 1;
      sync(run);
      if (run.lives > 0) return;
      run.overAt = performance.now();
      run.synth.dispose();
      playEnd(run.ctx);
      changePhase("over");
    },
    [changePhase, sync],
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
      run.synth.dispose();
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
    runRef.current = {
      ctx,
      synth: createSynth(ctx),
      song: createSong(),
      bars: nextBars(null, ctx.currentTime + 0.3),
      score: 0,
      lives: LIVES,
      combo: 0,
      maxCombo: 0,
      overAt: null,
    };
    changePhase("playing");
  }, [changePhase]);

  // 音の予約・逃した印の判定・画面の更新
  useEffect(() => {
    if (phase !== "playing" && phase !== "over") return;
    let frame = 0;
    let gameOverSent = false;
    const loop = () => {
      frame = requestAnimationFrame(loop);
      const run = runRef.current;
      if (!run || pausedRef.current) return;
      const { ctx, synth, song, bars } = run;
      const now = heardTime(ctx);
      // 判定の時刻（押した時刻からタイミング合わせの分を引くので、逃したかどうかも同じ分だけずらして見る。
      // ずらさないと、押すのが遅れる端末では、ぴったり押しても先に MISS になる）
      const judgeNow = now - offsetRef.current / 1000;

      if (phaseRef.current === "playing") {
        // 次の周を作り（次の周の印を先に見せるため、2周先まで）、鳴る少し前に伴奏を予約する
        while (bars[bars.length - 1].start < ctx.currentTime + 3) {
          bars.push(...nextBars(bars[bars.length - 1], 0));
        }
        for (const bar of bars) {
          if (bar.scheduled || bar.start > ctx.currentTime + 0.6) continue;
          bar.scheduled = true;
          scheduleBar(synth, song, bar.index, bar.start, bar.config.bpm, bar.count ? "count" : "groove");
        }
        // 逃した印
        for (const bar of bars) {
          bar.pattern.forEach((note, i) => {
            if (bar.hits[i] !== null || judgeNow < noteTime(bar, note) + GREAT_WINDOW) return;
            bar.hits[i] = "miss";
            bar.hitAt[i] = now;
            showJudgement("miss");
            breakCombo(run, true);
          });
        }
        // レベルが上がった（カウントか、その周の頭で出す）
        for (const bar of bars) {
          if (!bar.announce || now < bar.start) continue;
          bar.announce = false;
          showPopup(`レベル ${bar.level}！`);
        }
        // 古い周は捨てる
        while (bars.length > 4 && bars[0].start + bars[0].length * 2 < now) bars.shift();
      } else if (run.overAt !== null && !gameOverSent && performance.now() - run.overAt >= GAME_OVER_DELAY_MS) {
        gameOverSent = true;
        callbacksRef.current.onGameOver(run.score);
      }

      setView(viewAt(run.bars, now));
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [phase, breakCombo, showJudgement, showPopup]);

  // パッドをたたいた（timeStamp は押したときの event.timeStamp）
  const tap = useCallback(
    (pad: Pad, timeStamp: number) => {
      const run = runRef.current;
      if (!run || phaseRef.current !== "playing" || pausedRef.current) return;
      const { ctx, synth } = run;
      if (pad === 0) synth.don(ctx.currentTime);
      else synth.ka(ctx.currentTime);
      const time = contextTimeAt(ctx, timeStamp) - offsetRef.current / 1000;

      // いちばん近い、まだたたいていない同じパッドの印
      let best: { bar: Bar; i: number; diff: number } | null = null;
      for (const bar of run.bars) {
        bar.pattern.forEach((note, i) => {
          if (note.pad !== pad || bar.hits[i] !== null) return;
          const diff = time - noteTime(bar, note);
          if (!best || Math.abs(diff) < Math.abs(best.diff)) best = { bar, i, diff };
        });
      }
      const found = best as { bar: Bar; i: number; diff: number } | null;
      const hit = found ? judge(found.diff) : null;
      const id = ++idRef.current;
      if (found && hit) {
        found.bar.hits[found.i] = hit;
        found.bar.hitAt[found.i] = heardTime(ctx);
        run.combo += 1;
        run.maxCombo = Math.max(run.maxCombo, run.combo);
        if (run.combo % RECOVER_COMBO === 0 && run.lives < LIVES) run.lives += 1;
        run.score += notePoints(hit, found.bar.level, run.combo);
        setScore(run.score);
        callbacksRef.current.onScoreChange(run.score);
        sync(run);
      } else {
        // 印のないところ・違うパッドをたたいた（連打で点が入らないよう、コンボを切る）
        if (run.combo > 0) breakCombo(run, false);
      }
      showJudgement(hit ?? "miss");
      const padPopup = { id, pad, hit: hit ?? ("miss" as const) };
      setPadPopups((list) => [...list.slice(-3), padPopup]);
      window.setTimeout(() => setPadPopups((list) => list.filter((p) => p !== padPopup)), 500);
    },
    [breakCombo, showJudgement, sync],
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
    lives,
    combo,
    multiplier: multiplierFor(combo),
    maxCombo,
    judgement,
    popup,
    padPopups,
    offset,
    setOffset,
    unavailable,
    start,
    tap,
    openCalibration,
    closeCalibration,
  };
}

const noteTime = (bar: Bar, note: Note) => bar.start + (note.slot / SLOTS) * bar.length;

function makeBar(index: number, start: number, count: boolean, previous: Note[] | null, announce: boolean): Bar {
  const level = levelFor(index);
  const config = configFor(level);
  const pattern = count ? [] : createPattern(level, previous);
  return {
    index,
    level,
    config,
    count,
    start,
    length: barSeconds(config.bpm),
    pattern,
    hits: pattern.map(() => null),
    hitAt: pattern.map(() => 0),
    scheduled: false,
    announce,
  };
}

// last のあとに続く周。テンポが変わるとき（と最初）は、新しいテンポのカウントを1周はさむ
function nextBars(last: Bar | null, firstStart: number): Bar[] {
  const index = last ? (last.count ? last.index : last.index + 1) : 0;
  const start = last ? last.start + last.length : firstStart;
  if (last && last.count) return [makeBar(index, start, false, null, false)];
  const levelUp = index > 0 && levelFor(index - 1) < levelFor(index);
  const bpm = configFor(levelFor(index)).bpm;
  if (!last || last.config.bpm !== bpm) return [makeBar(index, start, true, null, levelUp)];
  return [makeBar(index, start, false, last.pattern, levelUp)];
}

// 今の時刻の画面の状態
function viewAt(bars: Bar[], now: number): MawaruView {
  const i = Math.max(
    0,
    bars.findIndex((bar) => now < bar.start + bar.length),
  );
  const current = bars[i];
  const next = bars[i + 1];
  const position = Math.max(0, Math.min(1, (now - current.start) / current.length));
  const marks: Mark[] = [];
  const flash = FLASH_MS / 1000;
  const length = current.length;
  // これから来る印は、たたくまでの時間で濃さを決める（周の変わり目でまとめて切り替えない）。
  // 針が通り過ぎた直後に、次の周の印が薄く出て、半周前までにだんだん濃くなる
  const upcoming = (bar: Bar, note: Note, n: number) => {
    const until = noteTime(bar, note) - now;
    const lead = until / length;
    marks.push({
      key: `${bar.index}-${n}`,
      slot: note.slot,
      pad: note.pad,
      state: "ahead",
      presence: lead <= 0.5 ? 1 : Math.max(0.25, 1 - ((lead - 0.5) / 0.5) * 0.75),
      approach: Math.max(0, Math.min(1, 1 - until / (length / 4))),
      age: 0,
    });
  };
  const judged = (bar: Bar, note: Note, n: number) => {
    const hit = bar.hits[n];
    if (hit === null || hit === undefined || now - bar.hitAt[n] >= flash) return;
    marks.push({
      key: `${bar.index}-${n}`,
      slot: note.slot,
      pad: note.pad,
      state: hit,
      presence: 1,
      approach: 1,
      age: (now - bar.hitAt[n]) / flash,
    });
  };
  // 前の周の終わりぎわに判定した印（周をまたいで光り終わるまで）
  const previous = bars[i - 1];
  previous?.pattern.forEach((note, n) => judged(previous, note, n));
  // 今の周
  current.pattern.forEach((note, n) =>
    current.hits[n] === null ? upcoming(current, note, n) : judged(current, note, n),
  );
  // 次の周: 針が通り過ぎたところ（今の周がカウントなら全部）
  if (next && !next.count) {
    next.pattern.forEach((note, n) => {
      if (!current.count && note.slot / SLOTS >= position) return;
      upcoming(next, note, n);
    });
  }
  const shown = current.count && next ? next : current;
  return {
    count: current.count,
    position,
    beatPhase: (position * 4) % 1,
    level: shown.level,
    pads: shown.config.pads,
    marks,
    bar: current.count ? -1 : current.index,
    barMs: current.length * 1000,
    pattern: current.pattern,
  };
}

// 終わりの音（予約した伴奏を止めたあとに、別に鳴らす）
function playEnd(ctx: AudioContext) {
  const synth = createSynth(ctx);
  const now = ctx.currentTime + 0.05;
  [392, 330, 262, 196].forEach((frequency, i) => synth.lead(frequency, now + i * 0.14, i === 3 ? 0.5 : 0.16, 0.07));
  window.setTimeout(() => synth.dispose(), 2000);
}
