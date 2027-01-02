// 第七採掘基地の紹介動画の構成。場面の並び・字幕・切りかえの光。render-film.mjs が読む
// 秒は、ボスの曲（138BPM）の拍（beat）で書く
export const slug = "outpost-defense";
export const title = "第七採掘基地";
export const beat = 60 / 138;
export const order = ["horde", "build", "evolve", "strike", "aurora", "magma", "steel", "boss"];
// 最後の画面の背景にするコマ
export const background = { scene: "horde", frame: 69 };
// 字幕。at・to は、その場面のはじめからの拍。lines の中の * * ではさんだところは、橙にする
export const captions = [
  // はじめのコマが、投稿の一覧で出る絵になる。字幕は動かさず、はじめから出しておく
  { scene: "horde", at: 0, to: 7.4, lines: ["この*大群*、", "守りきれる？"], size: 74, still: true },
  { scene: "build", at: 0, to: 5.9, lines: ["砲台を*置いて*"], size: 66 },
  { scene: "evolve", at: 0, to: 3.9, lines: ["*育てて*"], size: 72 },
  { scene: "evolve", at: 4, to: 9.8, lines: ["*進化*！"], size: 104 },
  { scene: "strike", at: 0.2, to: 5.9, lines: ["必殺技で、", "*一掃*。"], size: 76 },
  { scene: "aurora", at: 0, to: 2, lines: ["*全20ステージ*"], size: 62, note: "白銀の凍土", still: true },
  { scene: "magma", at: 0, to: 2, lines: ["*全20ステージ*"], size: 62, note: "黒煙の精錬所", still: true },
  { scene: "steel", at: 0, to: 2, lines: ["*全20ステージ*"], size: 62, note: "敵の中枢", still: true },
  { scene: "boss", at: 0.3, to: 4, lines: ["*巨大ボス*、", "襲来。"], size: 78 },
  { scene: "boss", at: 5, to: 10.8, lines: ["撃って、", "*撃ちまくれ*。"], size: 72 },
  { scene: "boss", at: 12, to: 15.6, lines: ["基地を、", "*守り抜け*。"], size: 80 },
];
// 最後の画面。end は秒
export const versions = [
  { suffix: "", end: 3.6, brand: "bottom" },
  // ショートは自動で繰り返すので短くし、画面の下に重なる部分には何も置かない
  { suffix: "-shorts", end: 1.9, brand: "top" },
];
