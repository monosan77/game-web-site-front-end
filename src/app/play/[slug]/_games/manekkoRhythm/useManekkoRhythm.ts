import { useCallback, useEffect, useRef, useState } from "react";
import type { GameProps } from "@/app/play/[slug]/_games/types";
import { getAudioContext, primeAudio } from "@/app/play/[slug]/_sound/audio";
import {
  EARS_ONLY_LEVEL,
  GAME_OVER_DELAY_MS,
  LIVES,
  RESULT_MS,
  SLOTS,
} from "@/app/play/[slug]/_games/manekkoRhythm/constants";
import {
  clearPoints,
  configFor,
  createPattern,
  levelFor,
  notePoints,
  type LevelConfig,
  type Note,
  type Pad,
} from "@/app/play/[slug]/_games/manekkoRhythm/logic";
import {
  barSeconds,
  contextTimeAt,
  GREAT_WINDOW,
  heardTime,
  judge,
  type Judgement,
} from "@/app/play/[slug]/_games/rhythm/clock";
import { createSong, scheduleBar, type Song } from "@/app/play/[slug]/_games/rhythm/music";
import { createSynth, type Synth } from "@/app/play/[slug]/_games/rhythm/synth";
import { useRhythmOffset } from "@/app/play/[slug]/_games/rhythm/useRhythmOffset";

// ready: 始める前 / calibrate: タイミング合わせ / playing: 遊んでいる / over: 終わり
export type ManekkoPhase = "ready" | "calibrate" | "playing" | "over";
// 今の小節。count: 始まりのカウント / call: お手本 / response: まねする番
export type Part = "count" | "call" | "response";
export type Hit = Judgement | "miss";
// 押したところ（まねする番の小節の中の位置 0〜1）と結果
export type Tap = { id: number; position: number; pad: Pad; hit: Hit };
export type Popup = { id: number; text: string; kind: "perfect" | "clear" | "miss" | "level" };
export type PadPopup = { id: number; pad: Pad; hit: Hit };

type Phrase = {
  index: number;
  level: number;
  config: LevelConfig;
  start: number;
  bar: number;
  pattern: Note[];
  hits: (Judgement | null)[];
  taps: Tap[];
  extra: number;
  scheduled: boolean;
  evaluated: boolean;
  // レベルが上がった最初のフレーズ（カウントかお手本が始まったら「レベル N！」を出す）
  announce: boolean;
  // お手本の前に1小節のカウントを入れる（最初のフレーズと、テンポが変わるとき）
  countIn: boolean;
};

export type ManekkoView = {
  part: Part;
  // 今の小節の中の位置（0〜1）と、拍の頭からの経過（0〜1。キャラが弾む）
  position: number;
  beatPhase: number;
  level: number;
  pads: 1 | 2;
  earsOnly: boolean;
  pattern: Note[];
  // お手本のうち、もう鳴った音の数
  played: number;
  taps: Tap[];
  // お手本がたたいた直後のパッド（キャラの動き）
  teacherHit: Pad | null;
  // 1小節の長さ（ms）
  barMs: number;
};

const EMPTY_VIEW: ManekkoView = {
  part: "count",
  position: 0,
  beatPhase: 0,
  level: 1,
  pads: 1,
  earsOnly: false,
  pattern: [],
  played: 0,
  taps: [],
  teacherHit: null,
  barMs: 0,
};

export function useManekkoRhythm({ onScoreChange, onGameOver, paused }: GameProps) {
  const [phase, setPhase] = useState<ManekkoPhase>("ready");
  const phaseRef = useRef<ManekkoPhase>("ready");
  const [view, setView] = useState<ManekkoView>(EMPTY_VIEW);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [cleared, setCleared] = useState(0);
  const [popup, setPopup] = useState<Popup | null>(null);
  const [padPopups, setPadPopups] = useState<PadPopup[]>([]);
  const [offset, setOffset] = useRhythmOffset();
  const [unavailable, setUnavailable] = useState(false);

  const runRef = useRef<{
    ctx: AudioContext;
    synth: Synth;
    song: Song;
    phrases: Phrase[];
    score: number;
    lives: number;
    overAt: number | null;
  } | null>(null);
  const idRef = useRef(0);
  const offsetRef = useRef(offset);
  const pausedRef = useRef(paused);
  const callbacksRef = useRef({ onScoreChange, onGameOver });
  useEffect(() => {
    offsetRef.current = offset;
    callbacksRef.current = { onScoreChange, onGameOver };
  }, [offset, onScoreChange, onGameOver]);

  const changePhase = useCallback((next: ManekkoPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const showPopup = useCallback((text: string, kind: Popup["kind"]) => {
    const next = { id: ++idRef.current, text, kind };
    setPopup(next);
    window.setTimeout(() => setPopup((current) => (current === next ? null : current)), RESULT_MS);
  }, []);

  const addScore = useCallback((points: number) => {
    const run = runRef.current!;
    run.score += points;
    setScore(run.score);
    callbacksRef.current.onScoreChange(run.score);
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
    const synth = createSynth(ctx);
    const song = createSong();
    runRef.current = {
      ctx,
      synth,
      song,
      phrases: [makePhrase(0, ctx.currentTime + 0.3, null)],
      score: 0,
      lives: LIVES,
      overAt: null,
    };
    changePhase("playing");
  }, [changePhase]);

  // 音の予約・フレーズの判定・画面の更新
  useEffect(() => {
    if (phase !== "playing" && phase !== "over") return;
    let frame = 0;
    let gameOverSent = false;
    const loop = () => {
      frame = requestAnimationFrame(loop);
      const run = runRef.current;
      if (!run || pausedRef.current) return;
      const { ctx, synth, song, phrases } = run;
      const now = heardTime(ctx);
      // 判定の時刻（押した時刻からタイミング合わせの分を引くので、逃したかどうかも同じ分だけずらして見る。
      // ずらさないと、押すのが遅れる端末では、ぴったり押しても先に MISS になる）
      const judgeNow = now - offsetRef.current / 1000;

      if (phaseRef.current === "playing") {
        // 次のフレーズを作り、鳴る少し前に音を予約する
        const last = phrases[phrases.length - 1];
        if (last.start < ctx.currentTime + 1.5) {
          phrases.push(makePhrase(last.index + 1, last.start + last.bar * 2, last));
        }
        for (const phrase of phrases) {
          if (phrase.scheduled || leadIn(phrase) > ctx.currentTime + 0.6) continue;
          phrase.scheduled = true;
          const { bpm } = phrase.config;
          if (phrase.countIn) scheduleBar(synth, song, 0, phrase.start - phrase.bar, bpm, "count");
          scheduleBar(synth, song, phrase.index * 2, phrase.start, bpm, "groove");
          scheduleBar(synth, song, phrase.index * 2 + 1, phrase.start + phrase.bar, bpm, "groove");
          for (const note of phrase.pattern) {
            const at = phrase.start + (note.slot / SLOTS) * phrase.bar;
            if (note.pad === 0) synth.don(at);
            else synth.ka(at);
          }
        }
        // まねする番が終わったフレーズの判定
        for (const phrase of phrases) {
          if (phrase.evaluated || judgeNow < phrase.start + phrase.bar * 2 + GREAT_WINDOW) continue;
          phrase.evaluated = true;
          evaluate(run, phrase);
        }
        // レベルが上がった（フレーズのお手本が始まった瞬間に出す）
        for (const phrase of phrases) {
          if (!phrase.announce || now < leadIn(phrase)) continue;
          phrase.announce = false;
          showPopup(
            phrase.level === EARS_ONLY_LEVEL ? `レベル ${phrase.level}！ ここから耳だけ` : `レベル ${phrase.level}！`,
            "level",
          );
        }
        // 古いフレーズは捨てる
        while (phrases.length > 3 && phrases[0].evaluated) phrases.shift();
      } else if (run.overAt !== null && !gameOverSent && performance.now() - run.overAt >= GAME_OVER_DELAY_MS) {
        gameOverSent = true;
        callbacksRef.current.onGameOver(run.score);
      }

      setView(viewAt(run, now));
    };

    const evaluate = (run: NonNullable<typeof runRef.current>, phrase: Phrase) => {
      const missed = phrase.hits.some((hit) => hit === null);
      if (!missed && phrase.extra === 0) {
        const allPerfect = phrase.hits.every((hit) => hit === "perfect");
        addScore(clearPoints(allPerfect, phrase.level));
        setCleared((count) => count + 1);
        showPopup(allPerfect ? "パーフェクト！" : "いいね！", allPerfect ? "perfect" : "clear");
        return;
      }
      // たたかなかった音を MISS として見せる
      phrase.pattern.forEach((note, i) => {
        if (phrase.hits[i] === null) {
          phrase.taps.push({ id: ++idRef.current, position: note.slot / SLOTS, pad: note.pad, hit: "miss" });
        }
      });
      run.lives -= 1;
      setLives(run.lives);
      showPopup("ざんねん…", "miss");
      if (run.lives <= 0) {
        run.overAt = performance.now();
        run.synth.dispose();
        playEnd(run.ctx);
        changePhase("over");
      }
    };

    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [phase, addScore, changePhase, showPopup]);

  // パッドをたたいた（timeStamp は押したときの event.timeStamp）
  const tap = useCallback(
    (pad: Pad, timeStamp: number) => {
      const run = runRef.current;
      if (!run || phaseRef.current !== "playing" || pausedRef.current) return;
      const { ctx, synth } = run;
      if (pad === 0) synth.don(ctx.currentTime);
      else synth.ka(ctx.currentTime);
      const time = contextTimeAt(ctx, timeStamp) - offsetRef.current / 1000;

      const phrase = run.phrases.find(
        (p) => !p.evaluated && time >= p.start + p.bar - GREAT_WINDOW && time <= p.start + p.bar * 2 + GREAT_WINDOW,
      );
      if (!phrase) return;
      const responseStart = phrase.start + phrase.bar;
      const position = Math.max(0, Math.min(1, (time - responseStart) / phrase.bar));

      let best = -1;
      let bestDiff = Infinity;
      phrase.pattern.forEach((note, i) => {
        if (note.pad !== pad || phrase.hits[i] !== null) return;
        const diff = time - (responseStart + (note.slot / SLOTS) * phrase.bar);
        if (Math.abs(diff) < Math.abs(bestDiff)) {
          best = i;
          bestDiff = diff;
        }
      });
      const judgement = best >= 0 ? judge(bestDiff) : null;
      const id = ++idRef.current;
      if (judgement) {
        phrase.hits[best] = judgement;
        addScore(notePoints(judgement, phrase.level));
        phrase.taps.push({ id, position, pad, hit: judgement });
      } else {
        // 音のないところ・違うパッドをたたいた
        phrase.extra += 1;
        phrase.taps.push({ id, position, pad, hit: "miss" });
      }
      const padPopup = { id, pad, hit: judgement ?? ("miss" as const) };
      setPadPopups((list) => [...list.slice(-3), padPopup]);
      window.setTimeout(() => setPadPopups((list) => list.filter((p) => p !== padPopup)), 500);
    },
    [addScore],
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
    cleared,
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

// 新しいフレーズ（お手本の音はまだ予約しない）。after は前のフレーズが終わる時刻。
// テンポが変わるときは、いきなり速くならないよう、新しいテンポのカウントを1小節はさむ
function makePhrase(index: number, after: number, previous: Phrase | null): Phrase {
  const level = levelFor(index);
  const config = configFor(level);
  const pattern = createPattern(level, previous?.pattern ?? null);
  const bar = barSeconds(config.bpm);
  const countIn = !previous || previous.config.bpm !== config.bpm;
  return {
    index,
    level,
    config,
    start: after + (countIn ? bar : 0),
    bar,
    countIn,
    pattern,
    hits: pattern.map(() => null),
    taps: [],
    extra: 0,
    scheduled: false,
    evaluated: false,
    announce: index > 0 && level > levelFor(index - 1),
  };
}

// フレーズの音が鳴り始める時刻（カウントがあればその頭）
function leadIn(phrase: Phrase): number {
  return phrase.countIn ? phrase.start - phrase.bar : phrase.start;
}

// 今の時刻の画面の状態
function viewAt(run: { phrases: Phrase[] }, now: number): ManekkoView {
  const phrase = run.phrases.find((p) => now < p.start + p.bar * 2) ?? run.phrases[run.phrases.length - 1];
  if (now < phrase.start) {
    // カウント（始まりと、テンポが変わる前）
    const position = Math.max(0, Math.min(1, (now - (phrase.start - phrase.bar)) / phrase.bar));
    return {
      ...EMPTY_VIEW,
      part: "count",
      position,
      beatPhase: (position * 4) % 1,
      level: phrase.level,
      pads: phrase.config.pads,
      earsOnly: phrase.config.earsOnly,
      barMs: phrase.bar * 1000,
    };
  }
  const inCall = now < phrase.start + phrase.bar;
  const barStart = inCall ? phrase.start : phrase.start + phrase.bar;
  const position = Math.max(0, Math.min(1, (now - barStart) / phrase.bar));
  const noteTime = (note: Note) => phrase.start + (note.slot / SLOTS) * phrase.bar;
  const played = phrase.pattern.filter((note) => noteTime(note) <= now).length;
  const lastPlayed = inCall ? phrase.pattern[played - 1] : undefined;
  return {
    part: inCall ? "call" : "response",
    position,
    beatPhase: (position * 4) % 1,
    level: phrase.level,
    pads: phrase.config.pads,
    earsOnly: phrase.config.earsOnly,
    pattern: phrase.pattern,
    played: inCall ? played : phrase.pattern.length,
    taps: phrase.taps.slice(),
    teacherHit: lastPlayed && now - noteTime(lastPlayed) < 0.14 ? lastPlayed.pad : null,
    barMs: phrase.bar * 1000,
  };
}

// 終わりの音（予約した伴奏を止めたあとに、別に鳴らす）
function playEnd(ctx: AudioContext) {
  const synth = createSynth(ctx);
  const now = ctx.currentTime + 0.05;
  [392, 330, 262, 196].forEach((frequency, i) => synth.lead(frequency, now + i * 0.14, i === 3 ? 0.5 : 0.16, 0.07));
  window.setTimeout(() => synth.dispose(), 2000);
}
