// 計算ラッシュの問題と点数（React に依存しない純粋関数）
import {
  COMBO_MAX,
  COMBO_STEP,
  LEVEL_MAX,
  LEVEL_UP_EVERY,
  POINTS_PER_LEVEL,
} from "@/app/play/[slug]/_games/keisanRush/constants";

export type Problem = {
  // 画面に出す式（× ÷ − を使う）と、答え（0 以上の整数）
  text: string;
  answer: number;
};

type Kind = "add" | "sub" | "mul" | "div" | "add2" | "sub2" | "three";

const between = (min: number, max: number, random: () => number) => min + Math.floor(random() * (max - min + 1));

// レベルごとに出す問題の種類（新しく増えた種類ほど多めに出す）
export function kindsFor(level: number): Kind[] {
  const ladder: Kind[] = ["add", "sub", "mul", "div", "add2", "sub2", "three"];
  // レベル6からは、1けたの足し算・引き算は出さない（簡単すぎる問題ばかりにならないように）
  const unlocked = ladder
    .slice(0, Math.min(ladder.length, level))
    .filter((kind) => level < 6 || (kind !== "add" && kind !== "sub"));
  // 最後に増えた種類を2倍出す
  return [...unlocked, unlocked[unlocked.length - 1]];
}

function make(kind: Kind, random: () => number): Problem {
  switch (kind) {
    case "add": {
      const a = between(1, 9, random);
      const b = between(1, 9, random);
      return { text: `${a} + ${b}`, answer: a + b };
    }
    case "sub": {
      const a = between(2, 18, random);
      const b = between(1, Math.min(9, a), random);
      return { text: `${a} − ${b}`, answer: a - b };
    }
    case "mul": {
      const a = between(2, 9, random);
      const b = between(2, 9, random);
      return { text: `${a} × ${b}`, answer: a * b };
    }
    case "div": {
      const b = between(2, 9, random);
      const answer = between(2, 9, random);
      return { text: `${b * answer} ÷ ${b}`, answer };
    }
    case "add2": {
      const a = between(11, 89, random);
      const b = between(5, 59, random);
      return { text: `${a} + ${b}`, answer: a + b };
    }
    case "sub2": {
      const a = between(21, 99, random);
      const b = between(6, a - 1, random);
      return { text: `${a} − ${b}`, answer: a - b };
    }
    case "three": {
      // 3つの数（かけ算は先に計算する）
      if (random() < 0.5) {
        const a = between(2, 9, random);
        const b = between(2, 9, random);
        const c = between(1, 9, random);
        return random() < 0.5 || a * b - c < 0
          ? { text: `${a} × ${b} + ${c}`, answer: a * b + c }
          : { text: `${a} × ${b} − ${c}`, answer: a * b - c };
      }
      const a = between(5, 30, random);
      const b = between(1, 9, random);
      const c = between(1, Math.min(9, a + b), random);
      return { text: `${a} + ${b} − ${c}`, answer: a + b - c };
    }
  }
}

// 次の問題（前と同じ式は出さない）
export function createProblem(level: number, previous: Problem | null, random: () => number = Math.random): Problem {
  const kinds = kindsFor(level);
  for (;;) {
    const problem = make(kinds[Math.floor(random() * kinds.length)], random);
    if (problem.answer >= 0 && problem.text !== previous?.text) return problem;
  }
}

// 正解した数からレベル（1から LEVEL_MAX まで）
export const levelFor = (correct: number) => Math.min(LEVEL_MAX, 1 + Math.floor(correct / LEVEL_UP_EVERY));

// 連続正解の倍率（combo はこの問題より前に続けて正解した数）
export const multiplierFor = (combo: number) => Math.min(COMBO_MAX, 1 + combo * COMBO_STEP);

// 1問の点
export const pointsFor = (level: number, combo: number) => Math.round(POINTS_PER_LEVEL * level * multiplierFor(combo));

// 入力した数字を判定する。答えの桁数に届いたら正解か不正解を決める（届くまでは null）
export function check(input: string, answer: number): "correct" | "wrong" | null {
  const target = String(answer);
  if (input.length < target.length) return null;
  return input === target ? "correct" : "wrong";
}
