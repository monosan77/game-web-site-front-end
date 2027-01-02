// 動画の音。ゲームのボスの曲と効果音を、映像で起きた時刻どおりに鳴らして書き出す（ゲームの music.ts・sounds.ts をそのまま使う）
import { ENEMIES } from "@/app/play/[slug]/_games/outpost/enemies";
import type { BattleEvent } from "@/app/play/[slug]/_games/outpost/logic";
import { songFor } from "@/app/play/[slug]/_games/outpost/music";
import * as sounds from "@/app/play/[slug]/_games/outpost/sounds";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import { openMusicBus } from "@/app/play/[slug]/_sound/mixer";

type Entry = { t: number; event: BattleEvent | { type: "act"; sound: string } };
const RATE = 44100;
const MUSIC = 0.72;

Object.assign(window, {
  renderSound: async (log: Entry[], play: number, total: number) => {
    const ctx = new OfflineAudioContext(2, Math.ceil(total * RATE), RATE);
    let now = 0;
    Object.defineProperty(ctx, "currentTime", { get: () => now });
    Object.defineProperty(ctx, "resume", { value: async () => {} });
    Object.assign(window, {
      AudioContext: function () {
        return ctx;
      },
    });
    primeAudio();

    const song = songFor({ chapter: 0, wave: 1, waves: 1, boss: "boss", over: false }).song!;
    const bus = openMusicBus(ctx as unknown as AudioContext, song.space, song.reverb);
    bus.output.gain.setValueAtTime(MUSIC, 0);
    const six = 60 / song.bpm / 4;
    for (let i = 0; i * six < play - 0.01; i++) {
      song.play({ ctx: ctx as unknown as AudioContext, output: bus.output, now: i * six + 0.005 }, i, six, 2);
    }
    for (const { t, event } of log) {
      now = t;
      if (event.type === "fire") sounds.playFire(event.kind);
      else if (event.type === "blast") sounds.playBlast();
      else if (event.type === "skill") sounds.playSkill(event.key);
      else if (event.type === "block" && event.broken) sounds.playShatter();
      else if (event.type === "die") {
        const { boss } = ENEMIES[event.kind];
        sounds.playDie(Boolean(boss));
        if (boss) {
          // 爆発を聞かせるため、曲を少し下げる
          bus.output.gain.setTargetAtTime(MUSIC * 0.3, t, 0.04);
          bus.output.gain.setTargetAtTime(MUSIC, t + 1, 0.3);
        }
      } else if (event.type === "act") {
        if (event.sound === "build") sounds.playBuild();
        else sounds.playUpgrade(event.sound === "evolve");
      }
    }
    // 最後の画面: 曲を止めて、守りきったときの音で締める
    bus.output.gain.cancelScheduledValues(play);
    bus.output.gain.setTargetAtTime(0, play, 0.12);
    now = play;
    sounds.playWon(total - play > 3 ? 3 : 0);

    const buffer = await ctx.startRendering();
    const [left, right] = [buffer.getChannelData(0), buffer.getChannelData(1)];
    const pcm = new Int16Array(left.length * 2);
    for (let i = 0; i < left.length; i++) {
      pcm[i * 2] = Math.max(-1, Math.min(1, left[i])) * 32767;
      pcm[i * 2 + 1] = Math.max(-1, Math.min(1, right[i])) * 32767;
    }
    const bytes = new Uint8Array(pcm.buffer);
    let text = "";
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(text);
  },
});
