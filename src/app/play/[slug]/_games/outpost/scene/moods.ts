import type { Mood } from "@/app/play/[slug]/_games/outpost/stages";
import type { Vec } from "@/app/play/[slug]/_games/outpost/scene/kit";

// 時間帯と天気ごとの、光と地面の色
export type Look = {
  exposure: number;
  // 金属への映り込みの強さ
  shine: number;
  sky: readonly [top: string, bottom: string, strength: number];
  sun: readonly [color: string, strength: number];
  sunAt: Vec;
  rim: readonly [color: string, strength: number];
  // 遠くのかすみ
  haze: string;
  // 流れる砂ぼこり
  dust: readonly [color: string, opacity: number, count: number];
  // 投光器の、地面を照らす強さと、にじむ光の強さ
  lamp: readonly [pool: number, halo: number];
  // 盤の外の起伏の高さ
  hill: number;
  ground: string;
  patches: readonly string[];
  ripples: readonly [light: string, dark: string];
  // 道。外側のふちから中央へ
  road: readonly [edge: string, bank: string, side: string, rut: string, middle: string, crown: string];
  rock: readonly [string, string, string];
};

export const LOOKS: Record<Mood, Look> = {
  // 夕暮れの赤い砂
  dusk: {
    exposure: 1.02,
    shine: 0.35,
    sky: ["#a9b8cf", "#8a4a2a", 0.95],
    sun: ["#ffc48a", 4.4],
    sunAt: [-9, 6.2, 1.5],
    rim: ["#7f9ccf", 1.2],
    haze: "#a96a45",
    dust: ["#c98a5e", 0.2, 16],
    lamp: [0.34, 1],
    hill: 1.9,
    ground: "#a4633f",
    patches: ["#8f4d2c", "#c07a4a", "#9b5732", "#b86d40"],
    ripples: ["#dca070", "#6f3a20"],
    road: ["#5f3019", "#6d3b22", "#7d4829", "#7a4529", "#95593a", "#8a5232"],
    rock: ["#8a4a2c", "#a05a36", "#74391f"],
  },
  // 真昼の白い谷
  noon: {
    exposure: 1,
    shine: 0.4,
    sky: ["#bcd3ea", "#b08a5c", 1.3],
    sun: ["#fff0d2", 4],
    sunAt: [-6, 10, 3.5],
    rim: ["#9fc0e8", 0.8],
    haze: "#d2b78e",
    dust: ["#e6cfa6", 0.16, 12],
    lamp: [0.08, 0.5],
    hill: 2.4,
    ground: "#b89262",
    patches: ["#a07b4e", "#cba878", "#ab8656", "#c49d6b"],
    ripples: ["#e2c79a", "#83633d"],
    road: ["#6f5434", "#7d603d", "#8c6e48", "#876944", "#a18158", "#94764e"],
    rock: ["#a3835a", "#bb9a6e", "#8a6c48"],
  },
  // 曇り空の下の、鉄さびと黒い鉱石
  iron: {
    exposure: 1.1,
    shine: 0.45,
    sky: ["#b9c4cf", "#5a4038", 1.35],
    sun: ["#f1e2d2", 3],
    sunAt: [-7, 7, -2],
    rim: ["#90a8c8", 1.3],
    haze: "#75605a",
    dust: ["#8d7a74", 0.18, 14],
    lamp: [0.26, 0.9],
    hill: 1.7,
    ground: "#76483c",
    patches: ["#5d372f", "#8b584a", "#694036", "#7f5146"],
    ripples: ["#a37463", "#41251f"],
    road: ["#37221d", "#432a24", "#50352d", "#4c322b", "#64463c", "#593d34"],
    rock: ["#4b3f40", "#5e5051", "#3a3032"],
  },
  // 砂嵐の近づく、黄色い空
  storm: {
    exposure: 1.02,
    shine: 0.3,
    sky: ["#d8c48e", "#7d5a2c", 1.35],
    sun: ["#ffd98e", 2.8],
    sunAt: [-8, 5.6, -3],
    rim: ["#d9b36a", 0.9],
    haze: "#b08a4e",
    dust: ["#d3ab69", 0.3, 26],
    lamp: [0.34, 1.1],
    hill: 2.6,
    ground: "#94703e",
    patches: ["#7a5a2f", "#ab8650", "#866438", "#a07a46"],
    ripples: ["#cba768", "#5b4122"],
    road: ["#4c371d", "#5a4224", "#694f2d", "#644b2a", "#80623a", "#735732"],
    rock: ["#7b5f3a", "#937247", "#614a2c"],
  },
  // 月明かりと投光器
  night: {
    exposure: 1.05,
    shine: 0.5,
    sky: ["#4f74c4", "#15131c", 0.5],
    sun: ["#86a8ff", 1.15],
    sunAt: [-7, 8, -3.5],
    rim: ["#6f9cff", 1.1],
    haze: "#141a29",
    dust: ["#46557a", 0.14, 14],
    lamp: [1, 1.5],
    hill: 2.3,
    ground: "#6e5a4c",
    patches: ["#574639", "#7d6757", "#62503f", "#735f50"],
    ripples: ["#94806c", "#3a2e25"],
    road: ["#2c231c", "#372c24", "#44372d", "#403329", "#574739", "#4c3e32"],
    rock: ["#5b4d45", "#6f5f55", "#463b35"],
  },
};
