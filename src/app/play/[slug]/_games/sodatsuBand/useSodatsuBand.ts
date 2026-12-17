import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { getAudioContext, primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  BPM,
  FALL_BEATS,
  FLASH_MS,
  GAME_OVER_DELAY_MS,
  GROW_POINTS,
  MAX_STAGE,
  STAGES,
} from "@/app/play/[slug]/_games/sodatsuBand/constants";
import {
  createSongNotes,
  grow,
  notePoints,
  sectionAt,
  shrink,
  type Growth,
  type Lane,
  type LaneNote,
} from "@/app/play/[slug]/_games/sodatsuBand/logic";
import {
  barSeconds,
  contextTimeAt,
  GREAT_WINDOW,
  heardTime,
  judge,
  type Judgement,
} from "@/app/play/[slug]/_games/rhythm/clock";
import {
  chordAt,
  createSong,
  note as pitch,
  scheduleBand,
  scheduleBar,
  scheduleFinale,
  type Song,
} from "@/app/play/[slug]/_games/rhythm/music";
import { SLOTS } from "@/app/play/[slug]/_games/rhythm/pattern";
import { createSynth, type Synth } from "@/app/play/[slug]/_games/rhythm/synth";
import { useRhythmOffset } from "@/app/play/[slug]/_games/rhythm/useRhythmOffset";

// ready: 始める前 / calibrate: タイミング合わせ / playing: 演奏中 / over: 曲が終わった
export type SodatsuPhase = "ready" | "calibrate" | "playing" | "over";
export type Hit = Judgement | "miss";
export type Popup = { id: number; text: string; up: boolean };
export type Counts = { perfect: number; great: number; miss: number };

// 1小節。index は曲の小節の番号（カウントは -1）
type Bar = {
  index: number;
  start: number;
  length: number;
  notes: LaneNote[];
  hits: (Hit | null)[];
  hitAt: number[];
  scheduled: boolean;
};

// 落ちてくるノーツ（y は 0: 上の端〜1: 判定の線）
export type FallingNote = { key: string; lane: Lane; y: number; state: "ahead" | Hit; age: number };

export type SodatsuView = {
  count: boolean;
  // 今の小節の中の位置（0〜1）と、拍の頭からの経過（0〜1）
  position: number;
  beatPhase: number;
  section: string;
  // 曲の進み具合（0〜1）
  progress: number;
  notes: FallingNote[];
  // 画面の確認（Playwright）のための値
  bar: number;
  barMs: number;
  pattern: LaneNote[];
};

const EMPTY_VIEW: SodatsuView = {
  count: true,
  position: 0,
  beatPhase: 0,
  section: sectionAt(0).name,
  progress: 0,
  notes: [],
  bar: -1,
  barMs: barSeconds(BPM) * 1000,
  pattern: [],
};

type Run = {
  ctx: AudioContext;
  synth: Synth;
  song: Song;
  bars: Bar[];
  growth: Growth;
  maxStage: number;
  counts: Counts;
  score: number;
  finaleScheduled: boolean;
  endAt: number;
  overAt: number | null;
};

export function useSodatsuBand({ onScoreChange, onGameOver, paused }: GameProps) {
  const [phase, setPhase] = useState<SodatsuPhase>("ready");
  const phaseRef = useRef<SodatsuPhase>("ready");
  const [view, setView] = useState<SodatsuView>(EMPTY_VIEW);
  const [score, setScore] = useState(0);
  const [growth, setGrowth] = useState<Growth>({ stage: 1, gauge: 0 });
  const [result, setResult] = useState<{ maxStage: number; counts: Counts } | null>(null);
  const [judgement, setJudgement] = useState<{ id: number; hit: Hit } | null>(null);
  const [popup, setPopup] = useState<Popup | null>(null);
  const [pressed, setPressed] = useState<{ id: number; lane: Lane } | null>(null);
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

  const changePhase = useCallback((next: SodatsuPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const showJudgement = useCallback((hit: Hit) => {
    const next = { id: ++idRef.current, hit };
    setJudgement(next);
    window.setTimeout(() => setJudgement((current) => (current === next ? null : current)), 500);
  }, []);

  // 段階が変わったら知らせる（楽器は次の小節から加わる・お休みする）
  const changeGrowth = useCallback((run: Run, next: Growth) => {
    const before = run.growth.stage;
    run.growth = next;
    run.maxStage = Math.max(run.maxStage, next.stage);
    setGrowth(next);
    if (next.stage === before) return;
    const up = next.stage > before;
    const instrument = STAGES[(up ? next.stage : before) - 1];
    const popupValue = {
      id: ++idRef.current,
      text: up ? `${instrument}が入った！` : `${instrument}がお休み…`,
      up,
    };
    setPopup(popupValue);
    window.setTimeout(() => setPopup((current) => (current === popupValue ? null : current)), 1400);
  }, []);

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
    const length = barSeconds(BPM);
    const countStart = ctx.currentTime + 0.3;
    const songNotes = createSongNotes();
    const bars: Bar[] = [
      { index: -1, start: countStart, length, notes: [], hits: [], hitAt: [], scheduled: false },
      ...songNotes.map((notes, index) => ({
        index,
        start: countStart + length * (index + 1),
        length,
        notes,
        hits: notes.map(() => null),
        hitAt: notes.map(() => 0),
        scheduled: false,
      })),
    ];
    runRef.current = {
      ctx,
      synth: createSynth(ctx),
      song: createSong(),
      bars,
      growth: { stage: 1, gauge: 0 },
      maxStage: 1,
      counts: { perfect: 0, great: 0, miss: 0 },
      score: 0,
      finaleScheduled: false,
      endAt: countStart + length * (songNotes.length + 1),
      overAt: null,
    };
    setGrowth({ stage: 1, gauge: 0 });
    changePhase("playing");
  }, [changePhase]);

  // 音の予約・逃したノーツ・曲の終わり・画面の更新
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
        // 鳴る少し前に、そのときの段階で伴奏を予約する（段階が変わると、次の小節から楽器が増える・減る）
        for (const bar of bars) {
          if (bar.scheduled || bar.start > ctx.currentTime + 0.4) continue;
          bar.scheduled = true;
          if (bar.index < 0) scheduleBar(synth, song, 0, bar.start, BPM, "count");
          else scheduleBand(synth, song, bar.index, bar.start, BPM, run.growth.stage);
        }
        if (!run.finaleScheduled && run.endAt <= ctx.currentTime + 0.4) {
          run.finaleScheduled = true;
          scheduleFinale(synth, song, bars.length - 1, run.endAt, run.growth.stage);
        }
        // 逃したノーツ
        for (const bar of bars) {
          bar.notes.forEach((note, i) => {
            if (bar.hits[i] !== null || judgeNow < noteTime(bar, note) + GREAT_WINDOW) return;
            bar.hits[i] = "miss";
            bar.hitAt[i] = now;
            run.counts.miss += 1;
            showJudgement("miss");
            changeGrowth(run, shrink(run.growth, true));
          });
        }
        // 曲が終わった（最後の「ジャーン」が鳴ってから少しあと）
        if (now >= run.endAt + 0.6) {
          run.overAt = performance.now();
          setResult({ maxStage: run.maxStage, counts: { ...run.counts } });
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
  }, [phase, changeGrowth, changePhase, showJudgement]);

  // パッドをたたいた（timeStamp は押したときの event.timeStamp）
  const tap = useCallback(
    (lane: Lane, timeStamp: number) => {
      const run = runRef.current;
      if (!run || phaseRef.current !== "playing" || pausedRef.current) return;
      const { ctx, synth, song, bars } = run;
      const time = contextTimeAt(ctx, timeStamp) - offsetRef.current / 1000;
      // その小節の和音の 根音・3度・5度 をマリンバで鳴らす（自分の音がメロディーになる）
      const current = bars.find((bar) => time < bar.start + bar.length) ?? bars[bars.length - 1];
      const chord = chordAt(song, Math.max(0, current.index));
      synth.marimba(pitch(chord[lane], 1), ctx.currentTime);
      setPressed({ id: ++idRef.current, lane });

      // いちばん近い、まだたたいていない同じパッドのノーツ
      let best: { bar: Bar; i: number; diff: number } | null = null;
      for (const bar of bars) {
        if (bar.start > time + 1 || bar.start + bar.length < time - 1) continue;
        bar.notes.forEach((note, i) => {
          if (note.lane !== lane || bar.hits[i] !== null) return;
          const diff = time - noteTime(bar, note);
          if (!best || Math.abs(diff) < Math.abs(best.diff)) best = { bar, i, diff };
        });
      }
      const found = best as { bar: Bar; i: number; diff: number } | null;
      const hit = found ? judge(found.diff) : null;
      if (found && hit) {
        found.bar.hits[found.i] = hit;
        found.bar.hitAt[found.i] = heardTime(ctx);
        run.counts[hit] += 1;
        run.score += notePoints(hit, run.growth.stage);
        setScore(run.score);
        callbacksRef.current.onScoreChange(run.score);
        changeGrowth(run, grow(run.growth, hit));
        showJudgement(hit);
      } else {
        // 音のないところをたたいた（連打で育たないよう、ゲージが少し減る）
        changeGrowth(run, shrink(run.growth, false));
      }
    },
    [changeGrowth, showJudgement],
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
    stage: growth.stage,
    gauge: growth.stage >= MAX_STAGE ? 1 : growth.gauge / GROW_POINTS,
    result,
    judgement,
    popup,
    pressed,
    offset,
    setOffset,
    unavailable,
    start,
    tap,
    openCalibration,
    closeCalibration,
  };
}

const noteTime = (bar: Bar, note: LaneNote) => bar.start + (note.slot / SLOTS) * bar.length;

// 今の時刻の画面の状態
function viewAt(run: Run, now: number): SodatsuView {
  const { bars } = run;
  const current = bars.find((bar) => now < bar.start + bar.length) ?? bars[bars.length - 1];
  const position = Math.max(0, Math.min(1, (now - current.start) / current.length));
  const fall = (current.length / 4) * FALL_BEATS;
  const flash = FLASH_MS / 1000;
  const notes: FallingNote[] = [];
  for (const bar of bars) {
    if (bar.start > now + fall || bar.start + bar.length < now - 1) continue;
    bar.notes.forEach((note, i) => {
      const until = noteTime(bar, note) - now;
      const hit = bar.hits[i];
      if (until > fall) return;
      if (hit === null) {
        notes.push({ key: `${bar.index}-${i}`, lane: note.lane, y: 1 - until / fall, state: "ahead", age: 0 });
      } else if (now - bar.hitAt[i] < flash) {
        notes.push({
          key: `${bar.index}-${i}`,
          lane: note.lane,
          y: hit === "miss" ? 1 - until / fall : 1,
          state: hit,
          age: (now - bar.hitAt[i]) / flash,
        });
      }
    });
  }
  const songStart = bars[1]?.start ?? current.start;
  return {
    count: current.index < 0,
    position,
    beatPhase: (position * 4) % 1,
    section: sectionAt(Math.max(0, current.index)).name,
    progress: Math.max(0, Math.min(1, (now - songStart) / (run.endAt - songStart))),
    notes,
    bar: current.index,
    barMs: current.length * 1000,
    pattern: current.notes,
  };
}
