// リズムゲームの伴奏。コード進行に沿って、ドラム・ベース・和音を1小節ずつ予約する
import type { Synth } from "@/app/play/[slug]/_games/rhythm/synth";
import { barSeconds } from "@/app/play/[slug]/_games/rhythm/clock";

// 和音（ド = 0 から数えた半音）
const CHORDS = {
  C: [0, 4, 7],
  Dm: [2, 5, 9],
  Em: [4, 7, 11],
  F: [5, 9, 12],
  G: [7, 11, 14],
  Am: [9, 12, 16],
} as const;
type ChordName = keyof typeof CHORDS;

// よく使われる明るい進行（4小節でひと回り）
const PROGRESSIONS: ChordName[][] = [
  ["C", "G", "Am", "F"],
  ["Am", "F", "C", "G"],
  ["F", "G", "Em", "Am"],
  ["C", "Am", "Dm", "G"],
];

const C4 = 261.63;
const note = (semitone: number, octave = 0) => C4 * 2 ** (semitone / 12 + octave);

export type Song = { progression: ChordName[] };

export function createSong(random: () => number = Math.random): Song {
  return { progression: PROGRESSIONS[Math.floor(random() * PROGRESSIONS.length)] };
}

// 伴奏の厚さ。full: ハイハット・ベース・和音 / light: プレイヤーの音が聞こえるよう、ハイハットと軽いベースだけ / count: カウント（メトロノーム）
export type BackingStyle = "full" | "light" | "count";

// bar 番目（0から）の小節を start（AudioContext の時刻）から鳴らす
export function scheduleBar(synth: Synth, song: Song, bar: number, start: number, bpm: number, style: BackingStyle) {
  const beat = barSeconds(bpm) / 4;
  const chord = CHORDS[song.progression[bar % song.progression.length]];
  const root = chord[0];

  if (style === "count") {
    for (let i = 0; i < 4; i++) synth.click(start + beat * i, i === 0);
    return;
  }

  for (let i = 0; i < 8; i++) {
    const at = start + (beat / 2) * i;
    if (style === "full" || i % 2 === 0) synth.hat(at, style === "full" ? 0.07 : 0.05);
  }
  if (style === "full") {
    // ドン・カッとまぎれないよう、太鼓（キック・スネア）は小節の頭だけ軽く
    synth.kick(start, 0.3);
    synth.chord(
      chord.map((semitone) => note(semitone)),
      start,
      barSeconds(bpm) * 0.95,
    );
    for (let i = 0; i < 4; i++) synth.bass(note(root, -2), start + beat * i, beat * 0.8);
  } else {
    synth.kick(start, 0.35);
    synth.bass(note(root, -2), start, beat * 1.6, 0.1);
  }
}
