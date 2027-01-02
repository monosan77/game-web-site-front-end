// 第七採掘基地の動画の一覧。render-film.mjs に名前を渡して選ぶ
// 似た動画が並ばないよう、1本ごとに、型（宣伝・検証・比較・クイズ・大群・攻略）と、画面の作り・曲・字幕の出し方を変えている
// 字幕の中の数字や勝ち負けは、ゲームのルールで本当に試した結果（plays.json・play-scenes.ts）。ゲームの強さを調整したら、試し直す
import { readFileSync } from "node:fs";
import * as trailer from "./outpost-film.mjs";

const SHORT = [{ suffix: "-shorts", end: 1.9, brand: "top" }];

// 検証: いちばん安い砲台だけでクリアできるか
const gun = {
  slug: "outpost-defense-gun-only",
  beat: 1,
  order: ["g0", "g1", "g2", "g3", "g4", "g5", "g6"],
  background: { scene: "g6", frame: 90 },
  banner: { tag: "検証", text: "*機関砲だけ*でクリアできる？" },
  hud: "battle",
  // 帯の字幕の、まんなかの高さ
  subtitle: 812,
  music: [{ scene: "g0", chapter: 0 }],
  results: { lost: "敗北…", won: "クリア！" },
  captions: [
    { scene: "g0", at: 0, to: 2.2, sub: ["使うのは、いちばん安い", "砲台 *機関砲だけ*"] },
    { scene: "g1", at: 0, to: 3.4, sub: ["ステージ1-3 鉄鉱の丘", "序盤は *余裕*"] },
    { scene: "g2", at: 0, to: 2.6, sub: ["進化先は、連射が速い", "*多銃身砲* を選択"] },
    { scene: "g3", at: 0, to: 3.9, sub: ["*重戦車* の装甲に、", "弾がほとんど効かない"] },
    { scene: "g3", at: 4.5, to: 7.4, sub: ["第11波で *敗北*"] },
    { scene: "g4", at: 0, to: 3.4, sub: ["進化先を、一撃が重い", "*狙撃砲* に変えて再挑戦"] },
    { scene: "g5", at: 0, to: 4, sub: ["さっき負けた第11波も、", "*耐えた*"] },
    { scene: "g6", at: 0, to: 5.9, sub: ["最後の波。", "残り耐久は *たったの2*"] },
    { scene: "g6", at: 6.9, to: 8.6, sub: ["機関砲だけでも", "*クリアできる*（ぎりぎり）"] },
  ],
  versions: SHORT,
};

// 比較: 同じ砲台でも、置く場所で勝ち負けが変わる
const pane = (gate, good) => [
  { scene: gate, y: 196, label: "入口のそば", tone: "bad" },
  { scene: good, y: 508, label: "曲がり角のそば", tone: "good" },
];
const place = {
  slug: "outpost-defense-placement",
  beat: 1,
  order: [0, 1, 2, 3].map((i) => pane(`p${i}gate`, `p${i}good`)).concat(["p4"]),
  background: { scene: "p4", frame: 60 },
  hud: "battle",
  subtitle: 812,
  music: [{ scene: "p0gate", chapter: 1 }],
  results: { lost: "敗北", won: "クリア！" },
  captions: [
    { scene: "p0gate", at: 0, to: 2.8, lines: ["*置く場所*だけで、", "勝ち負けが変わる"], size: 46, y: 136, still: true },
    { scene: "p1gate", at: 0, to: 3.8, lines: ["砲台の種類と", "買う順番は*同じ*"], size: 46, y: 136 },
    { scene: "p2gate", at: 0, to: 3.6, lines: ["でも、上の基地は", "もう*限界*…"], size: 46, y: 136 },
    { scene: "p2gate", at: 4.2, to: 6.4, lines: ["上は*敗北*、", "下は*無傷*"], size: 46, y: 136 },
    { scene: "p3gate", at: 0, to: 5.4, lines: ["ちがいは、輪の中に", "入る*道の長さ*"], size: 46, y: 136 },
    { scene: "p3gate", at: 0.8, to: 5.4, lines: ["約*5.5*マス"], size: 50, y: 440, x: 350 },
    { scene: "p3gate", at: 1.6, to: 5.4, lines: ["約*9.5*マス"], size: 50, y: 752, x: 400 },
    { scene: "p4", at: 0, to: 5.6, lines: ["曲がり角なら*無傷*で", "最後まで守りきった"], size: 44, y: 140 },
    { scene: "p4", at: 1, to: 5.6, sub: ["迷ったら *曲がり角の内側* へ"] },
  ],
  versions: SHORT,
};

// クイズ: 重戦車を止められるのはどれ
const choices = [
  ["A", "機関砲", "14基"],
  ["B", "榴弾砲", "8基"],
  ["C", "電磁塔", "6基"],
];
const quiz = {
  slug: "outpost-defense-quiz-tank",
  beat: 1,
  order: ["q0", "q1", "q2", "q3", "q4", "q5"],
  background: { scene: "q1", frame: 100 },
  choices: { scene: "q1", from: 0.3, to: 5.2, count: 3, items: choices },
  tally: { q2: 8, q3: 8, q4: 8 },
  music: [{ scene: "q0", chapter: 2, level: 0 }],
  cues: [
    { scene: "q1", at: 2.2, sound: "tick" },
    { scene: "q1", at: 3.2, sound: "tick" },
    { scene: "q1", at: 4.2, sound: "tick" },
    { scene: "q2", at: 5.5, sound: "wrong" },
    { scene: "q3", at: 5.5, sound: "wrong" },
    { scene: "q4", at: 5, sound: "right" },
  ],
  captions: [
    { scene: "q0", at: 0, to: 2.6, lines: ["この*重戦車*、", "どう止める？"], size: 66, still: true },
    { scene: "q1", at: 0, to: 5.2, lines: ["同じ資材で買うなら", "*正解はどれ？*"], size: 50 },
    { scene: "q2", at: 0, to: 6.4, lines: ["A *機関砲* 14基"], size: 54, y: 170 },
    { scene: "q2", at: 5.5, to: 6.4, lines: ["*不正解*"], size: 92, y: 440 },
    { scene: "q3", at: 0, to: 6.4, lines: ["B *榴弾砲* 8基"], size: 54, y: 170 },
    { scene: "q3", at: 5.5, to: 6.4, lines: ["*不正解*"], size: 92, y: 440 },
    { scene: "q4", at: 0, to: 6.4, lines: ["C *電磁塔* 6基"], size: 54, y: 170 },
    { scene: "q4", at: 5, to: 6.4, lines: ["*全滅！正解*"], size: 76, y: 440 },
    { scene: "q5", at: 0, to: 3.6, lines: ["電磁塔は、装甲を", "*無視*して当たる"], size: 54 },
  ],
  versions: SHORT,
};

// 大群: 曲も切りかえもない1カット。砲台と爆発の音だけを聞かせる
const swarm = {
  slug: "outpost-defense-swarm",
  beat: 1,
  order: ["swarm"],
  background: { scene: "swarm", frame: 120 },
  counter: { goal: 100 },
  music: [],
  captions: [{ scene: "swarm", at: 0, to: 3, lines: ["敵*100体* 対", "砲台*10基*"], size: 68, still: true }],
  versions: [{ suffix: "-shorts", end: 1.7, brand: "top" }],
};

// 攻略（横向き）: 1-5 六脚要塞を、耐久を1つも減らさずに倒す手順
const card = (scene, step, title, lines, more = {}) => ({ scene, step, title, lines, ...more });
const guide = {
  slug: "outpost-defense-guide-1-5",
  size: [960, 540],
  fit: { y: 36, scale: 0.9 },
  beat: 1,
  order: ["u0", "u1", "u2", "u3", "u4", "u5", "u6", "u7", "u8", "u9"],
  background: { scene: "u0", frame: 30 },
  hud: "battle",
  header: { tag: "攻略", text: "1-5 六脚要塞、来襲", note: "ふつう・永久強化なし" },
  bare: ["u0"],
  music: [
    { scene: "u0", boss: true },
    { scene: "u1", chapter: 0 },
    { scene: "u8", boss: true },
  ],
  results: { won: "防衛成功！" },
  cards: [
    card("u1", "完成形", "砲台は11基だけ", ["電磁塔 4基", "冷却塔 3基", "榴弾砲 2基", "機関砲 2基", "", "道の*曲がり角*に集める"]),
    card("u2", "開始前", "はじめの3基", ["① 榴弾砲　出口の手前", "② 冷却塔　最初の角", "③ 電磁塔　中央", "", "資材260で、", "*ちょうど3基*置ける"]),
    card("u3", "第1〜2波", "冷却塔を増やす", ["④ 機関砲　空の敵用", "⑤ 冷却塔　②の隣", "", "*足を遅くする*ほど、", "ほかの砲台が多く撃てる"]),
    card("u4", "第3〜5波", "重戦車に備える", ["⑥⑦ 電磁塔　入口側", "", "重戦車には機関砲も", "榴弾砲もほぼ効かない。", "*装甲を無視*する", "電磁塔で倒す"]),
    card("u5", "第6〜8波", "最初の進化", ["榴弾砲 → *重榴弾砲*", "　爆発が広くなる", "冷却塔 → *脆化塔*", "　敵が受けるダメージ", "　が3割増える", "", "⑧ 榴弾砲を、中央に足す"]),
    card("u6", "第8〜11波", "1基ずつ育てきる", ["電磁塔 → *融解塔*", "　装甲を溶かす", "機関砲 → *多銃身砲*", "", "薄く広げず、", "*進化まで一気に*育てる", "", "⑨ 冷却塔を、中央に足す"]),
    card("u7", "第12〜15波", "入口側を固める", ["⑥⑦ → *融解塔*", "溶けた装甲には、", "榴弾砲も効く", "", "⑩電磁塔 ⑪機関砲を足す"]),
    card("u8", "最後の波", "六脚要塞", ["無人車を呼びながら進む。", "*入口で遅くして*、", "電磁塔で撃ち続ける", "", "軌道砲撃は、", "ボスと敵が*固まった所*へ"]),
    card("u9", "まとめ", "置く順番", ["①榴弾砲 ②冷却塔 ③電磁塔", "④機関砲 ⑤冷却塔", "⑥⑦電磁塔 ⑧榴弾砲", "⑨冷却塔 ⑩電磁塔 ⑪機関砲", "", "この順番で、", "*耐久20のまま*クリア"]),
  ],
  captions: [
    { scene: "u0", at: 0, to: 2.7, lines: ["*六脚要塞*が倒せない？"], size: 62, y: 440, still: true },
    { scene: "u0", at: 2.7, to: 5.5, lines: ["*耐久を減らさず*勝つ手順"], size: 58, y: 440 },
  ],
  versions: [{ suffix: "", end: 5, brand: "none" }],
};

// 1章の解説実況（横向き・声つき）。ステージごとに書き出して、join-film.mjs で1本につなぐ。台本は chapter1-script.mjs
const chapter = JSON.parse(readFileSync(new URL("./chapter1.json", import.meta.url), "utf8"));
const SONGS = { op: [{ boss: true }], "1-1": [{ chapter: 0 }], "1-2": [{ chapter: 1 }], "1-3": [{ chapter: 2 }], "1-4": [{ chapter: 3 }], "1-5": [{ chapter: 0 }, { at: 4, boss: true }] };
export const talks = Object.fromEntries(
  chapter.films.map(({ id, name, scenes }, n) => [
    `talk-${id}`,
    {
      slug: `outpost-defense-chapter1-${n}`,
      size: [960, 540],
      beat: 1,
      order: scenes.map((scene) => scene.name),
      background: { scene: scenes[0].name, frame: 40 },
      talk: { id, name, scenes, voices: chapter.voices },
      music: SONGS[id].map(({ at = 0, ...song }) => ({ scene: scenes[at].name, ...song })),
      results: { won: "クリア！", lost: "敗北…" },
      captions: [],
      credit: "声: VOICEVOX:ずんだもん / VOICEVOX:四国めたん",
      versions: [{ suffix: "", end: n === chapter.films.length - 1 ? 5 : 0, brand: "none" }],
    },
  ]),
);

export const films = { trailer, gun, place, quiz, swarm, guide, ...talks };
