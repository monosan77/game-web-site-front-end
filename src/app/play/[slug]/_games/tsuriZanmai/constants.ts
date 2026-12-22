// つりざんまいの調整できる値

// 制限時間（秒）
export const TIME_LIMIT = 60;
// うきが沈むまでの時間（秒。この間でランダム）
export const WAIT_MIN = 1.2;
export const WAIT_MAX = 3.2;
// フェイント（ちょんちょん）の回数の上限
export const NIBBLES_MAX = 2;
// 糸を巻く速さ（1秒に縮む距離）
export const REEL_SPEED = 30;
// 巻いている間に張りが上がる速さ（1秒あたり。これ + 魚の引き × PULL_TENSION）
export const REEL_TENSION = 25;
export const PULL_TENSION = 55;
// 離している間に張りが下がる速さ（1秒あたり）
export const RELAX_SPEED = 90;
// 離している間に魚が遠ざかる速さ（1秒あたり。× 魚の引き）
export const ESCAPE_SPEED = 8;
// 張りがこれ以上で糸が切れる
export const TENSION_MAX = 100;
// かかったときの張り
export const TENSION_START = 25;
// 魚がこの距離より遠くへ行ったら逃げられる（かかったときの距離 + これ）
export const ESCAPE_MARGIN = 30;
// あばれる（引きが強くなる）長さと、強さの倍率
export const SURGE_MIN = 0.5;
export const SURGE_MAX = 1.2;
export const SURGE_POWER = 1.6;
// 釣れた・逃げたの表示（秒）
export const CATCH_SHOW = 1.2;
export const MISS_SHOW = 0.9;
// 残りこの秒数から、1秒ごとに音で知らせる
export const HURRY_SECONDS = 5;
export const GAME_OVER_DELAY_MS = 2000;

export type FishKind = {
  id: string;
  name: string;
  // 基本の点（大きさで 0.8〜1.2 倍）
  points: number;
  // 引きの強さ（0〜1）
  strength: number;
  // 大きさ（cm）
  minSize: number;
  maxSize: number;
  // 出やすさ
  weight: number;
  // 「！」が出てから合わせられる時間（秒）
  biteWindow: number;
  // かかったときの距離
  distance: number;
  // 絵の色（背中・わき腹・おなか）と長さ（絵の上の大きさ）
  color: string;
  side: string;
  belly: string;
  scale: number;
};

export const FISH: FishKind[] = [
  {
    id: "boot",
    name: "長ぐつ",
    points: 10,
    strength: 0.1,
    minSize: 25,
    maxSize: 28,
    weight: 7,
    biteWindow: 1,
    distance: 50,
    color: "#4a2e1c",
    side: "#7a4a2c",
    belly: "#a8683c",
    scale: 0.8,
  },
  {
    id: "aji",
    name: "こあじ",
    points: 30,
    strength: 0.25,
    minSize: 12,
    maxSize: 20,
    weight: 30,
    biteWindow: 0.9,
    distance: 55,
    color: "#3f6474",
    side: "#b7c6c4",
    belly: "#f3f6f4",
    scale: 0.6,
  },
  {
    id: "saba",
    name: "さば",
    points: 60,
    strength: 0.4,
    minSize: 25,
    maxSize: 40,
    weight: 24,
    biteWindow: 0.8,
    distance: 65,
    color: "#1d5a74",
    side: "#8fb9c0",
    belly: "#f6f9fa",
    scale: 0.8,
  },
  {
    id: "tai",
    name: "たい",
    points: 120,
    strength: 0.55,
    minSize: 30,
    maxSize: 50,
    weight: 17,
    biteWindow: 0.75,
    distance: 75,
    color: "#c93650",
    side: "#ef8796",
    belly: "#fde4e6",
    scale: 0.95,
  },
  {
    id: "suzuki",
    name: "すずき",
    points: 180,
    strength: 0.7,
    minSize: 40,
    maxSize: 70,
    weight: 11,
    biteWindow: 0.65,
    distance: 85,
    color: "#36454f",
    side: "#a9b5bf",
    belly: "#f2f5f7",
    scale: 1.1,
  },
  {
    id: "katsuo",
    name: "かつお",
    points: 300,
    strength: 0.85,
    minSize: 50,
    maxSize: 80,
    weight: 7,
    biteWindow: 0.55,
    distance: 95,
    color: "#18264a",
    side: "#62789c",
    belly: "#e6eaf1",
    scale: 1.25,
  },
  {
    id: "maguro",
    name: "まぐろ",
    points: 600,
    strength: 1,
    minSize: 100,
    maxSize: 200,
    weight: 4,
    biteWindow: 0.5,
    distance: 100,
    color: "#0c1a30",
    side: "#566884",
    belly: "#dde4ec",
    scale: 1.5,
  },
];
