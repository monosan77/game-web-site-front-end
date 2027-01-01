// 第七採掘基地の効果音。荒野の採掘基地の攻防戦。機関砲、榴弾砲、噴き出す冷気、放電と、警報・鉄の響き。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { fm, glide, strike, sweep, tone, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes, refuse } from "@/app/play/[slug]/_sound/phrases";
import { STAR_DELAY, STAR_STEP } from "@/app/play/[slug]/_games/outpost/constants";
import type { SkillKey } from "@/app/play/[slug]/_games/outpost/skills";
import type { TowerKind } from "@/app/play/[slug]/_games/outpost/towers";

// 警報。ひずんだサイレンが、うなりながら上がる
const siren = (c: Channel, n: Note, duration: number, to: number) =>
  tone(c, { ...n, type: "sawtooth", duration, to, attack: 0.05, release: 0.18, cutoff: 3, q: 2.5, detune: [-9, 8] });
// 低い金管。遠くから響くような太い音
const lowBrass = (c: Channel, n: Note, duration: number) =>
  tone(c, {
    ...n,
    type: "sawtooth",
    duration,
    attack: 0.05,
    release: 0.3,
    cutoff: 2,
    cutoffTo: 5,
    detune: [-7, 0, 6],
  });
// 鉄をたたいて締める音
const clank = (c: Channel, n: Note) =>
  strike(c, n, [
    [1, 1, 0.14],
    [2.76, 0.7, 0.1],
    [5.4, 0.4, 0.05],
    [8.9, 0.2, 0.03],
  ]);

// 同じ音が重なってうるさくならないよう、種類ごとに間を空ける
const lastPlayed = new Map<string, number>();
function openEvery(key: string, seconds: number, reverb = 0.12) {
  const channel = openChannel({ space: "outdoor", reverb });
  if (!channel || channel.now - (lastPlayed.get(key) ?? -1) < seconds) return null;
  lastPlayed.set(key, channel.now);
  return channel;
}

export function playFire(kind: TowerKind) {
  const channel = openEvery(
    kind,
    { gun: 0.08, howitzer: 0.12, cooler: 0.18, coil: 0.13, launcher: 0.14, flamer: 0.16, lance: 0.14, relay: 1 }[kind],
  );
  if (!channel) return;
  if (kind === "gun") {
    // 乾いた発射音と、薬莢の小さな響き
    sweep(channel, { filter: "bandpass", from: 1900, to: 480, duration: 0.06, volume: 0.11, q: 0.9 });
    glide(channel, { from: 210, to: 80, duration: 0.045, volume: 0.1 });
    strike(channel, { frequency: 3400, delay: 0.05, volume: 0.007 }, [
      [1, 1, 0.05],
      [1.6, 0.5, 0.03],
    ]);
  } else if (kind === "howitzer") {
    glide(channel, { from: 130, to: 36, duration: 0.2, volume: 0.27 });
    sweep(channel, { filter: "lowpass", from: 1700, to: 160, duration: 0.24, volume: 0.17 });
  } else if (kind === "cooler") {
    // 圧縮した冷気が抜ける
    sweep(channel, { filter: "highpass", from: 5200, to: 2100, duration: 0.24, volume: 0.028 });
    glide(channel, { from: 620, to: 260, duration: 0.09, volume: 0.02 });
  } else if (kind === "launcher") {
    // 筒から飛び出し、尾を引いて遠ざかる
    glide(channel, { from: 190, to: 70, duration: 0.08, volume: 0.13 });
    sweep(channel, { filter: "bandpass", from: 700, to: 2600, duration: 0.34, volume: 0.075, q: 1.2 });
  } else if (kind === "flamer") {
    // 炎の吹き出す低いうなり
    sweep(channel, { filter: "lowpass", from: 520, to: 900, duration: 0.26, volume: 0.06 });
  } else if (kind === "lance") {
    // レールを走る高い音から、鋼を打つ一撃
    glide(channel, { from: 1500, to: 210, duration: 0.12, volume: 0.07 });
    sweep(channel, { filter: "highpass", from: 3800, to: 900, duration: 0.16, volume: 0.05 });
    clank(channel, { frequency: 260, delay: 0.02, volume: 0.05 });
  } else {
    // 放電
    tone(channel, {
      frequency: 118,
      to: 58,
      volume: 0.075,
      type: "sawtooth",
      duration: 0.11,
      release: 0.07,
      cutoff: 26,
      q: 4,
      detune: [-22, 0, 27],
    });
    sweep(channel, { filter: "bandpass", from: 5200, to: 1700, duration: 0.12, volume: 0.06, q: 3 });
  }
}

export function playBlast() {
  const channel = openEvery("blast", 0.1, 0.3);
  if (!channel) return;
  glide(channel, { from: 100, to: 30, duration: 0.28, volume: 0.27 });
  sweep(channel, { filter: "lowpass", from: 2400, to: 130, duration: 0.36, volume: 0.2 });
}

// 機体が壊れる。鉄板のひしゃげる音
export function playDie(big: boolean) {
  const channel = openEvery("die", big ? 0 : 0.07, big ? 0.4 : 0.12);
  if (!channel) return;
  if (big) {
    glide(channel, { from: 90, to: 24, duration: 0.9, volume: 0.32 });
    sweep(channel, { filter: "lowpass", from: 3200, to: 90, duration: 1.1, volume: 0.26 });
    [0, 0.14, 0.31, 0.5].forEach((delay, i) => clank(channel, { frequency: 190 - i * 32, delay, volume: 0.12 }));
    return;
  }
  clank(channel, { frequency: 330, volume: 0.045 });
  sweep(channel, { filter: "bandpass", from: 1500, to: 300, duration: 0.1, volume: 0.07, q: 1 });
}

// バリアが割れる
export function playShatter() {
  const channel = openEvery("shatter", 0.12, 0.3);
  if (!channel) return;
  [1900, 2700, 3900].forEach((frequency, i) =>
    strike(channel, { frequency, delay: i * 0.03, volume: 0.022 }, [
      [1, 1, 0.16],
      [1.52, 0.6, 0.1],
    ]),
  );
}

// 砲台が妨害される。電波の乱れる音
export function playJam() {
  const channel = openEvery("jam", 0.6, 0.2);
  if (!channel) return;
  [0, 0.09, 0.18].forEach((delay, i) =>
    tone(channel, {
      frequency: 740 - i * 190,
      to: 180,
      delay,
      volume: 0.035,
      type: "square",
      duration: 0.06,
      release: 0.03,
      cutoff: 5,
    }),
  );
}

export function playSkill(key: SkillKey) {
  const channel = openChannel({ space: "outdoor", reverb: 0.45 });
  if (!channel) return;
  if (key === "strike") {
    // 空から落ちてくる一撃
    glide(channel, { from: 1700, to: 120, duration: 0.18, volume: 0.09 });
    glide(channel, { from: 85, to: 22, duration: 1.1, delay: 0.06, volume: 0.36 });
    sweep(channel, { filter: "lowpass", from: 3800, to: 80, duration: 1.2, delay: 0.06, volume: 0.3 });
  } else if (key === "pulse") {
    siren(channel, { frequency: 220, volume: 0.06 }, 0.24, 880);
    sweep(channel, { filter: "bandpass", from: 6200, to: 240, duration: 0.9, delay: 0.2, volume: 0.13, q: 2 });
  } else {
    // 動力がいっぱいまで上がる
    siren(channel, { frequency: 98, volume: 0.08 }, 0.7, 392);
    lowBrass(channel, { frequency: 147, delay: 0.55, volume: 0.1 }, 0.6);
    clank(channel, { frequency: 300, delay: 0.55, volume: 0.1 });
  }
}

// 据え付ける。油圧で降りて、2か所を締める
export function playBuild() {
  const channel = openChannel({ space: "outdoor", reverb: 0.18 });
  if (!channel) return;
  glide(channel, { from: 95, to: 60, duration: 0.14, volume: 0.2 });
  clank(channel, { frequency: 410, delay: 0.12, volume: 0.09 });
  clank(channel, { frequency: 520, delay: 0.22, volume: 0.09 });
}

export function playUpgrade(evolved: boolean) {
  const channel = openChannel({ space: "outdoor", reverb: 0.25 });
  if (!channel) return;
  clank(channel, { frequency: 390, volume: 0.08 });
  // 動力の回転が上がる
  siren(channel, { frequency: 110, delay: 0.06, volume: 0.05 }, evolved ? 0.5 : 0.24, evolved ? 440 : 220);
  clank(channel, { frequency: 620, delay: evolved ? 0.6 : 0.32, volume: 0.09 });
  if (evolved) lowBrass(channel, { frequency: 110, delay: 0.6, volume: 0.09 }, 0.5);
}

export function playSell() {
  const channel = openChannel({ space: "outdoor", reverb: 0.12 });
  if (!channel) return;
  clank(channel, { frequency: 470, volume: 0.08 });
  clank(channel, { frequency: 300, delay: 0.09, volume: 0.09 });
}

// 砲台を選ぶ・ステージを選ぶ。小さなスイッチの音
export function playPick() {
  const channel = openChannel({ space: "outdoor", reverb: 0.06 });
  if (!channel) return;
  clank(channel, { frequency: 880, volume: 0.035 });
  glide(channel, { from: 420, to: 260, duration: 0.03, volume: 0.06 });
}

// 基地を強化する。ボルトを締めて、動力が入る
export function playBuy() {
  const channel = openChannel({ space: "outdoor", reverb: 0.2 });
  if (!channel) return;
  [0, 0.07, 0.14].forEach((delay, i) => clank(channel, { frequency: 440 + i * 90, delay, volume: 0.06 }));
  siren(channel, { frequency: 147, delay: 0.18, volume: 0.045 }, 0.22, 294);
  fm(channel, { frequency: 587, delay: 0.38, volume: 0.07, ratio: 3.5, index: 1, decay: 0.9 });
}

// 出撃。格納庫の扉が開く
export function playDeploy() {
  const channel = openChannel({ space: "outdoor", reverb: 0.4 });
  if (!channel) return;
  clank(channel, { frequency: 210, volume: 0.12 });
  sweep(channel, { filter: "lowpass", from: 300, to: 1300, duration: 0.7, volume: 0.12, attack: 0.2 });
  notes("D2 A2 D3").forEach((frequency, i) =>
    lowBrass(channel, { frequency, delay: 0.12 + i * 0.13, volume: 0.1 }, i === 2 ? 0.8 : 0.16),
  );
}

export function playRefuse() {
  const channel = openChannel();
  if (channel) refuse(channel);
}

// 敵が来る。警報が鳴り、ボスのときは低い金管が重なる
export function playWave(boss: boolean) {
  const channel = openChannel({ space: "outdoor", reverb: 0.4 });
  if (!channel) return;
  for (let i = 0; i < (boss ? 3 : 2); i++) {
    siren(channel, { frequency: 330, delay: i * 0.42, volume: 0.05 }, 0.3, 470);
  }
  if (boss) {
    notes("D2 Ab2 D2").forEach((frequency, i) =>
      lowBrass(channel, { frequency, delay: 0.1 + i * 0.5, volume: 0.13 }, i === 2 ? 1.1 : 0.42),
    );
  }
}

// 基地に入られた。外壁が重く鳴る
export function playLeak() {
  const channel = openEvery("leak", 0.15, 0.35);
  if (!channel) return;
  strike(channel, { frequency: 82, volume: 0.4 }, [
    [1, 1, 0.5],
    [1.48, 0.6, 0.35],
    [2.7, 0.35, 0.2],
    [5.1, 0.15, 0.1],
  ]);
  sweep(channel, { filter: "lowpass", from: 1100, to: 140, duration: 0.25, volume: 0.2 });
}

// 守りきった。低い金管が一段ずつ上がり、鉄の響きで締める。続けて、もらった★の数だけ、鐘を打つ（結果の★が出るのに合わせる）
export function playWon(stars: number) {
  const channel = openChannel({ space: "outdoor", reverb: 0.4 });
  if (!channel) return;
  const melody = notes("D3 A3 G3 D4");
  [0, 0.36, 0.72, 1.08].forEach((delay, i) => {
    const length = i === 3 ? 1.3 : 0.3;
    lowBrass(channel, { frequency: melody[i], delay, volume: 0.11 }, length);
    lowBrass(channel, { frequency: melody[i] / 2, delay, volume: 0.08 }, length);
  });
  for (const frequency of notes("F#4 A4")) lowBrass(channel, { frequency, delay: 1.08, volume: 0.05 }, 1.3);
  clank(channel, { frequency: 220, delay: 1.08, volume: 0.12 });
  notes("D5 F#5 A5")
    .slice(0, stars)
    .forEach((frequency, i) => {
      const delay = STAR_DELAY + i * STAR_STEP;
      fm(channel, { frequency, delay, volume: 0.1, ratio: 3.5, index: 1.2, decay: 1.3 });
      clank(channel, { frequency: frequency / 2, delay, volume: 0.05 });
    });
}

// 守りきれなかった。動力が落ちていく
export function playLost() {
  const channel = openChannel({ space: "outdoor", reverb: 0.45 });
  if (!channel) return;
  siren(channel, { frequency: 392, volume: 0.07 }, 1.5, 49);
  notes("D3 C3 G2").forEach((frequency, i) =>
    lowBrass(channel, { frequency, delay: 0.3 + i * 0.4, volume: 0.09 }, i === 2 ? 1 : 0.34),
  );
}
