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
// ド（C4）から semitone 半音、octave オクターブ上の音の高さ（Hz）
export const note = (semitone: number, octave = 0) => C4 * 2 ** (semitone / 12 + octave);

// bar 番目の小節の和音（ド = 0 から数えた半音。根音・3度・5度）
export function chordAt(song: Song, bar: number): readonly number[] {
  return CHORDS[
    song.progression[((bar % song.progression.length) + song.progression.length) % song.progression.length]
  ];
}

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

// バンドの伴奏（そだつバンド）。stage（1〜6）に応じて楽器が増える。
// 1: キック / 2: ハイハット / 3: ベース / 4: 和音（ピアノ） / 5: メロディー（対旋律） / 6: キラキラ（ベルの分散和音）
export function scheduleBand(synth: Synth, song: Song, bar: number, start: number, bpm: number, stage: number) {
  const beat = barSeconds(bpm) / 4;
  const chord = chordAt(song, bar);
  const [root, third, fifth] = chord;
  for (let i = 0; i < 4; i++) synth.kick(start + beat * i, i === 0 ? 0.34 : 0.26);
  if (stage >= 2) {
    for (let i = 0; i < 8; i++) synth.hat(start + (beat / 2) * i, i % 2 === 1 ? 0.075 : 0.045);
    // 2拍目・4拍目に軽いスネアで、ノリを出す
    synth.snare(start + beat, 0.12);
    synth.snare(start + beat * 3, 0.12);
  }
  if (stage >= 3) {
    // ベースは「ドン・ドドン」と少し跳ねる
    const bassNote = note(root, -2);
    synth.bass(bassNote, start, beat * 0.9, 0.15);
    synth.bass(bassNote, start + beat * 1.5, beat * 0.4, 0.12);
    synth.bass(note(fifth, -2), start + beat * 2, beat * 0.9, 0.14);
    synth.bass(bassNote, start + beat * 3, beat * 0.9, 0.13);
  }
  if (stage >= 4) {
    synth.chord(
      chord.map((semitone) => note(semitone)),
      start,
      barSeconds(bpm) * 0.95,
      0.04,
    );
  }
  if (stage >= 5) {
    // 対旋律: 2分音符で和音の音をなぞる（小節ごとに上がり下がりを変える）
    const line = bar % 2 === 0 ? [third, fifth] : [fifth, third];
    synth.lead(note(line[0], 1), start, beat * 1.8, 0.03);
    synth.lead(note(line[1], 1), start + beat * 2, beat * 1.8, 0.03);
  }
  if (stage >= 6) {
    // 8分音符で上がっていくベル
    const arpeggio = [root, third, fifth, root + 12, fifth, third, root + 12, fifth];
    arpeggio.forEach((semitone, i) => synth.bell(note(semitone, 1), start + (beat / 2) * i, 0.035));
  }
}

// 曲の最後の「ジャーン」（stage が高いほど厚い）
export function scheduleFinale(synth: Synth, song: Song, bar: number, at: number, stage: number) {
  const chord = chordAt(song, bar);
  synth.kick(at, 0.4);
  if (stage >= 2) synth.snare(at, 0.18);
  if (stage >= 3) synth.bass(note(chord[0], -2), at, 2, 0.16);
  if (stage >= 4) synth.chord([...chord.map((s) => note(s)), note(chord[0], 1)], at, 2.4, 0.05);
  if (stage >= 6) chord.forEach((s, i) => synth.bell(note(s, 1), at + i * 0.06, 0.05));
}
