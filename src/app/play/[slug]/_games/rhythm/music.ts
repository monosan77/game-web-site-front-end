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

// 伴奏の種類。groove: いつも同じ伴奏（拍ごとのキック・8分のハイハット・ベース・和音）。
// 聞く小節とたたく小節で伴奏を変えると拍がつかみにくくなるので、どの小節も同じにする。
// count: カウント（メトロノームと拍ごとのキック。テンポが変わる前の1小節にも使う）
export type BackingStyle = "groove" | "count";

// bar 番目（0から）の小節を start（AudioContext の時刻）から鳴らす
export function scheduleBar(synth: Synth, song: Song, bar: number, start: number, bpm: number, style: BackingStyle) {
  const beat = barSeconds(bpm) / 4;
  const chord = CHORDS[song.progression[bar % song.progression.length]];
  const root = chord[0];

  if (style === "count") {
    for (let i = 0; i < 4; i++) {
      synth.click(start + beat * i, i === 0);
      synth.kick(start + beat * i, 0.3);
    }
    return;
  }

  // 拍の頭ごとの軽いキックで「ドッ・ドッ・ドッ・ドッ」と拍を刻む（ドンより低く短いので混ざらない）
  for (let i = 0; i < 4; i++) synth.kick(start + beat * i, i === 0 ? 0.32 : 0.24);
  // ハイハットは裏拍を少し強く（「ツ・チ・ツ・チ」でノリを出す）
  for (let i = 0; i < 8; i++) synth.hat(start + (beat / 2) * i, i % 2 === 1 ? 0.075 : 0.045);
  synth.chord(
    chord.map((semitone) => note(semitone)),
    start,
    barSeconds(bpm) * 0.95,
  );
  for (let i = 0; i < 4; i++) synth.bass(note(root, -2), start + beat * i, beat * 0.7, 0.13);
}
