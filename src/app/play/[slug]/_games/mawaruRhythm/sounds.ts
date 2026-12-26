// まわるリズムの終わりの音。回る盤をオルゴールに見立て、ゼンマイが切れて止まる（遊んでいる間の音は rhythm/synth.ts）。
// ほかのゲームと似た音にならないよう、楽器・音階・素材はこのゲーム専用にする。効果音のオン・オフ設定に従う
import { strike, type Note } from "@/app/play/[slug]/_sound/instruments";
import { openChannel, type Channel } from "@/app/play/[slug]/_sound/mixer";
import { notes } from "@/app/play/[slug]/_sound/phrases";

// オルゴールの櫛の歯。澄んだ高い音に、はじいた瞬間の硬い響きが混ざる
const comb = (c: Channel, n: Note) =>
  strike(c, n, [
    [1, 1, 0.9],
    [2, 0.18, 0.4],
    [6.27, 0.3, 0.07],
    [11.4, 0.12, 0.02],
  ]);

// くるくる回る節がだんだん遅く低くなり、最後の1音を弾ききれずに「カチッ」と止まる
export function playEnd() {
  const channel = openChannel({ space: "room", reverb: 0.35 });
  if (!channel) return;
  let delay = 0.05;
  notes("A5 C#6 E6 C#6 A5 C#6 E6").forEach((frequency, i) => {
    // 遅くなるにつれて音も下がる（最後は半音の半分ほど低い）
    comb(channel, { frequency: frequency * (1 - 0.0006 * i ** 2), delay, volume: 0.2 - i * 0.012 });
    // 歯車のツメ
    strike(channel, { frequency: 2900 - i * 160, delay: delay + 0.03, volume: 0.03 }, [[1, 1, 0.02]]);
    delay += 0.09 * 1.32 ** i;
  });
  strike(channel, { frequency: 760, delay: delay - 0.12, volume: 0.16 }, [
    [1, 1, 0.04],
    [2.9, 0.6, 0.02],
  ]);
}
