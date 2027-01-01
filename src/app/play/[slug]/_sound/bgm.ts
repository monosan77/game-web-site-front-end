// BGM を流す（ゲーム共通）。曲は各ゲームの music.ts に書き、16分音符1つぶんずつ、少し先まで予約して鳴らす。
// 音声ファイルは使わないので、場面に合わせて楽器を増やしたり減らしたりできる（level）。曲の途中で変えても拍はずれない
import { useEffect } from "react";
import { getAudioContext, primeAudio } from "@/app/play/[slug]/_sound/audio";
import { openMusicBus, type Channel, type Space } from "@/app/play/[slug]/_sound/mixer";
import { isMusicEnabled, isSoundEnabled } from "@/app/play/[slug]/_sound/soundSetting";

export type Song = {
  bpm: number;
  space: Space;
  reverb: number;
  // channel.now に、曲のはじめから step 番目の16分音符を鳴らす。sixteenth はその長さ（秒）。
  // level は盛り上がり（0 が静か）。小節の頭でだけ変わる
  play: (channel: Channel, step: number, sixteenth: number, level: number) => void;
};
export type Scene = { song: Song; level: number };

// BGM 全体の音量。効果音の邪魔にならない大きさにする
const VOLUME = 0.6;
// 一時停止のあいだの音量
const PAUSED_VOLUME = 0.3;
// 先に予約しておく長さ（秒）。描画が一瞬止まっても途切れない長さにする
const LOOK_AHEAD = 0.35;
const TICK = 80;
// 曲の入れ替えにかける時間の目安（秒）
const FADE = 0.45;

type Playing = {
  song: Song;
  level: number;
  channel: Omit<Channel, "now">;
  bus: GainNode;
  close: () => void;
  step: number;
  at: number;
};

let wanted: Scene | null = null;
let paused = false;
let playing: Playing | null = null;
let timer: ReturnType<typeof setInterval> | null = null;

const volumeNow = () => VOLUME * (paused ? PAUSED_VOLUME : 1);

function start(ctx: AudioContext, { song, level }: Scene): Playing {
  const { output, close } = openMusicBus(ctx, song.space, song.reverb);
  output.gain.setValueAtTime(0, ctx.currentTime);
  output.gain.setTargetAtTime(volumeNow(), ctx.currentTime, FADE);
  return { song, level, channel: { ctx, output }, bus: output, close, step: 0, at: ctx.currentTime + 0.12 };
}

function stop() {
  if (!playing) return;
  const { bus, channel, close } = playing;
  const now = channel.ctx.currentTime;
  bus.gain.cancelScheduledValues(now);
  bus.gain.setTargetAtTime(0, now, FADE / 2);
  setTimeout(close, 2500);
  playing = null;
}

function tick() {
  const ctx = getAudioContext();
  const scene = isSoundEnabled() && isMusicEnabled() && !document.hidden ? wanted : null;
  if (!ctx || ctx.state !== "running") return;
  if (playing && (playing.song !== scene?.song || playing.channel.ctx !== ctx)) stop();
  if (!scene) return;
  playing ??= start(ctx, scene);
  const { song, channel } = playing;
  const sixteenth = 60 / song.bpm / 4;
  // 処理が止まっていて遅れたぶんは、拍を保ったまま飛ばす
  if (playing.at < ctx.currentTime) {
    const late = Math.ceil((ctx.currentTime - playing.at) / sixteenth);
    playing.step += late;
    playing.at += late * sixteenth;
  }
  while (playing.at < ctx.currentTime + LOOK_AHEAD) {
    if (playing.step % 16 === 0) playing.level = scene.level;
    song.play({ ...channel, now: playing.at }, playing.step, sixteenth, playing.level);
    playing.step++;
    playing.at += sixteenth;
  }
}

// 大きな音（ボスの爆発など）を目立たせるため、少しのあいだ BGM を下げる
export function duckBgm(seconds: number) {
  if (!playing) return;
  const { bus, channel } = playing;
  const now = channel.ctx.currentTime;
  bus.gain.cancelScheduledValues(now);
  bus.gain.setTargetAtTime(volumeNow() * 0.25, now, 0.04);
  bus.gain.setTargetAtTime(volumeNow(), now + seconds, 0.5);
}

// 画面を開いているあいだ BGM を流す。null なら止める。
// ブラウザは操作の前に音を鳴らせないため、はじめて画面に触れたときから流れる
export function useBgm(song: Song | null, level: number, isPaused: boolean) {
  useEffect(() => {
    wanted = song && { song, level };
    return () => {
      wanted = null;
    };
  }, [song, level]);

  useEffect(() => {
    paused = isPaused;
    if (!playing) return;
    const { bus, channel } = playing;
    bus.gain.cancelScheduledValues(channel.ctx.currentTime);
    bus.gain.setTargetAtTime(volumeNow(), channel.ctx.currentTime, 0.15);
  }, [isPaused]);

  useEffect(() => {
    timer ??= setInterval(tick, TICK);
    const wake = () => {
      if (isSoundEnabled() && getAudioContext()?.state !== "running") primeAudio();
    };
    // 画面を離れたら、すぐに止める
    document.addEventListener("visibilitychange", tick);
    for (const type of ["pointerup", "keydown"] as const) window.addEventListener(type, wake);
    return () => {
      document.removeEventListener("visibilitychange", tick);
      for (const type of ["pointerup", "keydown"] as const) window.removeEventListener(type, wake);
      if (timer) clearInterval(timer);
      timer = null;
      stop();
    };
  }, []);
}
