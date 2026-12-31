import type { Mood } from "@/app/play/[slug]/_games/outpost/stages";
import type { Vec } from "@/app/play/[slug]/_games/outpost/scene/kit";

// 時間帯と天気ごとの、光と地面の色
export type Look = {
  // 土地の種類。岩や遠くの塔の形と、地面の描き方が変わる
  biome: "sand" | "snow" | "works" | "citadel";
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

type Ground = Pick<Look, "biome" | "hill" | "ground" | "patches" | "ripples" | "road" | "rock">;

const SNOW: Ground = {
  biome: "snow",
  hill: 2.2,
  ground: "#c3d2de",
  patches: ["#a9bccb", "#dce7ef", "#b5c8d6", "#cfdde7"],
  ripples: ["#f2f8fc", "#8299ab"],
  road: ["#5b6f80", "#6c8193", "#7b90a1", "#74899a", "#94a8b7", "#879cac"],
  rock: ["#6f8496", "#a9dcf2", "#7fc2e4"],
};
const WORKS: Ground = {
  biome: "works",
  hill: 1.6,
  ground: "#5a4a45",
  patches: ["#463935", "#6b5851", "#503f3a", "#62504a"],
  ripples: ["#7f6a61", "#2d2320"],
  road: ["#231a18", "#2f2422", "#3b2e2b", "#372a27", "#4c3d38", "#43352f"],
  rock: ["#453732", "#7d5a48", "#332926"],
};
const CITADEL: Ground = {
  biome: "citadel",
  hill: 0.5,
  ground: "#565d6a",
  patches: ["#4b525e", "#636b79", "#505764", "#5d6472"],
  ripples: ["#7b8493", "#343a45"],
  road: ["#20242c", "#2b3039", "#353b46", "#313742", "#444b58", "#3b424e"],
  rock: ["#474e5b", "#596170", "#3a404b"],
};
const SAND = { biome: "sand" } as const;

export const LOOKS: Record<Mood, Look> = {
  // 夕暮れの赤い砂
  dusk: {
    ...SAND,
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
    ...SAND,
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
    ...SAND,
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
    ...SAND,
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
    ...SAND,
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
  // 晴れた朝の雪原
  snow: {
    ...SNOW,
    exposure: 0.92,
    shine: 0.5,
    sky: ["#cfe2f5", "#8fa2b4", 1.2],
    sun: ["#fff1dc", 3.3],
    sunAt: [-8, 7.5, 2.5],
    rim: ["#a9ccf2", 1.1],
    haze: "#c2d4e2",
    dust: ["#f4faff", 0.18, 12],
    lamp: [0.1, 0.6],
  },
  // 吹雪。白くかすむ
  blizzard: {
    ...SNOW,
    exposure: 0.95,
    shine: 0.35,
    sky: ["#b4c6d6", "#6f8294", 1.25],
    sun: ["#dfe9f2", 1.9],
    sunAt: [-7, 8, -2],
    rim: ["#9fbcd8", 1],
    haze: "#a3b5c4",
    dust: ["#ffffff", 0.34, 30],
    lamp: [0.36, 1.2],
    ground: "#a9bbc9",
    hill: 2.7,
  },
  // 極夜。緑のオーロラの明かり
  aurora: {
    ...SNOW,
    exposure: 1.05,
    shine: 0.6,
    sky: ["#3fae9a", "#1b2440", 0.75],
    sun: ["#8fd8ff", 1.2],
    sunAt: [-7, 8, -3.5],
    rim: ["#5affc0", 1.3],
    haze: "#10253a",
    dust: ["#4fd0b0", 0.12, 14],
    lamp: [0.5, 1],
    ground: "#8fa6b8",
  },
  // すすけた昼の空
  ash: {
    ...WORKS,
    exposure: 1.15,
    shine: 0.45,
    sky: ["#a9a39c", "#5a4238", 1.3],
    sun: ["#ffdcb4", 2.7],
    sunAt: [-7, 7, 1.5],
    rim: ["#c99a7a", 1],
    haze: "#6b5a50",
    dust: ["#8a7568", 0.26, 22],
    lamp: [0.3, 1],
  },
  // 炉の照り返し
  forge: {
    ...WORKS,
    exposure: 1.12,
    shine: 0.5,
    sky: ["#8f8390", "#7a3a1c", 1.05],
    sun: ["#ffb070", 3],
    sunAt: [-8, 5.5, -2.5],
    rim: ["#ff7a3a", 1.5],
    haze: "#5a3426",
    dust: ["#b0623a", 0.2, 18],
    lamp: [0.42, 1.2],
  },
  // 溶けた鉄が照らす夜
  magma: {
    ...WORKS,
    exposure: 1.15,
    shine: 0.5,
    sky: ["#5d5c86", "#6a2210", 0.8],
    sun: ["#c4a8ff", 1.2],
    sunAt: [-6, 8, -3],
    rim: ["#ff5a1e", 2.1],
    haze: "#2a1410",
    dust: ["#a8401a", 0.18, 16],
    lamp: [0.9, 1.5],
    ground: "#665149",
  },
  // 冷たい昼光の鋼の床
  steel: {
    ...CITADEL,
    exposure: 1.02,
    shine: 0.6,
    sky: ["#b4c2d6", "#4a4e5a", 1.2],
    sun: ["#eaf0ff", 2.8],
    sunAt: [-7, 8, 2],
    rim: ["#ff8a7a", 1],
    haze: "#6f7888",
    dust: ["#a4afc0", 0.12, 10],
    lamp: [0.25, 0.9],
  },
  // 放電の走る紫の夕べ
  volt: {
    ...CITADEL,
    exposure: 1.1,
    shine: 0.6,
    sky: ["#8f86d8", "#3a2c4a", 1.05],
    sun: ["#ffb4c4", 2.3],
    sunAt: [-8, 5.8, -2],
    rim: ["#9a7aff", 1.6],
    haze: "#43365e",
    dust: ["#8a74c0", 0.17, 16],
    lamp: [0.5, 1.2],
  },
  // 赤い警告灯の夜
  core: {
    ...CITADEL,
    exposure: 1.15,
    shine: 0.65,
    sky: ["#6a7aa8", "#3a1218", 0.8],
    sun: ["#a8bcff", 1.4],
    sunAt: [-6, 8, -3.5],
    rim: ["#ff3a3a", 2],
    haze: "#1c1018",
    dust: ["#7a2a34", 0.18, 14],
    lamp: [0.85, 1.4],
  },
};
