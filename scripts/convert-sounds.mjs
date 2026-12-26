// 効果音の素材（ogg など）を、どのブラウザでも鳴る短いモノラルの WAV に変換して public/sounds/ に置く。
// 前後の無音を切り、最大音量をそろえ、終わりをなめらかに消す。変換には Playwright のブラウザを使う。
//
//   node scripts/convert-sounds.mjs <素材のフォルダ>
//
// 素材を足すときは SOUNDS の「ゲーム名 → 素材の名前 → 元のファイル名（拡張子なし）」に足し、public/sounds/README.md も直す。
// public/sounds/<ゲーム名>/<素材の名前>-<番号>.wav ができ、sounds.ts の createSampler() で使う
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const SOUNDS = {
  airHockey: {
    puck: ["impactGeneric_light_000", "impactGeneric_light_001", "impactGeneric_light_002"],
    rail: ["impactPlank_medium_000", "impactPlank_medium_001"],
  },
  billiards: {
    ball: ["glass_002", "glass_006"],
    cushion: ["impactSoft_medium_000", "impactSoft_medium_001"],
    cue: ["select_001"],
    pocket: ["dropLeather"],
    rattle: ["die-throw-4"],
  },
  blockDrop: {
    lock: ["switch_005", "switch_006"],
    slam: ["impactSoft_heavy_000", "impactSoft_heavy_001"],
    move: ["click_005"],
    turn: ["toggle_001"],
  },
  blockPuzzle: {
    place: ["impactWood_medium_000", "impactWood_medium_001", "impactWood_medium_002"],
    pick: ["impactWood_light_000", "impactWood_light_001"],
  },
  breakout: {
    glass: ["impactGlass_light_000", "impactGlass_light_002", "impactGlass_light_004"],
    shatter: ["impactGlass_heavy_000", "impactGlass_heavy_003"],
    metal: ["impactMetal_medium_000", "impactMetal_medium_003"],
    paddle: ["impactSoft_medium_002", "impactSoft_medium_004"],
    boom: ["impactPunch_heavy_000", "impactPunch_heavy_003"],
  },
  bubbleShooter: {
    ceiling: ["impactPlate_heavy_001"],
    wet: ["bong_001"],
  },
  colorMole: {
    hit: ["impactPunch_medium_000", "impactPunch_medium_002"],
    boom: ["impactPunch_heavy_004"],
    switch: ["switch_002"],
  },
  colorSort: {
    bottle: ["impactGlass_medium_000", "impactGlass_medium_002"],
    cork: ["pluck_001", "pluck_002"],
  },
  dropCombo: {
    swap: ["toggle_004"],
    drum: ["die-throw-1"],
  },
  endlessJump: {
    land: ["footstep_grass_001", "footstep_grass_002"],
    coin: ["handleCoins2"],
    crash: ["impactPunch_heavy_002"],
  },
  game2048: {
    stop: ["switch_007"],
    slide: ["cloth3"],
  },
  gomoku: {
    stone: ["chip-lay-3", "impactPlank_medium_002"],
    board: ["impactPlank_medium_003"],
    bowl: ["chips-handle-5"],
    touch: ["click_003"],
  },
  hasamiShogi: {
    piece: ["impactWood_light_002", "impactWood_light_003", "impactWood_light_004"],
    board: ["impactPlank_medium_004"],
    lift: ["handleSmallLeather"],
  },
  jewelMatch: {
    crystal: ["impactGlass_light_001", "impactGlass_light_003"],
    swap: ["glass_003"],
    crack: ["impactGlass_heavy_001", "impactGlass_heavy_004"],
  },
  keisanRush: {
    key: ["switch_004"],
  },
  kotobaSagashi: {
    found: ["bookFlip2", "bookFlip3"],
    close: ["bookClose"],
    place: ["bookPlace1"],
  },
  makeTen: {
    bead: ["chips-stack-1", "chips-stack-3", "chips-stack-6"],
    clear: ["chips-collide-2", "chips-collide-4"],
    sweep: ["chips-handle-1"],
  },
  maruttoMerge: {
    drop: ["impactSoft_medium_003"],
  },
  minesweeper: {
    dig: ["footstep_snow_000", "footstep_snow_002", "footstep_snow_004"],
    cloth: ["clothBelt"],
    stake: ["impactWood_medium_003"],
    trigger: ["switch_001"],
    boom: ["impactPunch_heavy_001"],
    rubble: ["impactMining_001"],
  },
  miniGolf: {
    putt: ["impactMetal_light_001", "impactMetal_light_004"],
    wall: ["footstep_wood_000", "footstep_wood_003"],
    cup: ["die-throw-2", "die-throw-3"],
    bumper: ["error_008"],
  },
  nikakudori: {
    tile: ["impactPlate_light_000", "impactPlate_light_001", "impactPlate_light_003", "impactPlate_light_004"],
    shuffle: ["dice-shake-1"],
  },
  numberPlace: {
    write: ["scratch_001", "scratch_002"],
    memo: ["scratch_004"],
    erase: ["cloth2"],
  },
  oneStroke: {
    paper: ["cloth4"],
  },
  pinball: {
    flip: ["doorClose_4"],
    tin: ["impactTin_medium_000", "impactTin_medium_002"],
    target: ["metalClick"],
    spin: ["impactMetal_light_000"],
    hole: ["impactMetal_heavy_000"],
    knock: ["impactWood_heavy_002"],
    coil: ["metalLatch"],
  },
  pipeConnect: {
    turn: ["impactMetal_heavy_001", "impactMetal_heavy_003"],
    locked: ["impactPlate_heavy_003"],
    valve: ["creak3"],
  },
  reversi: {
    disc: ["impactPlate_medium_000", "impactPlate_medium_001"],
    flip: ["chip-lay-1", "chip-lay-2"],
  },
  roadCrossing: {
    hop: ["footstep_carpet_001", "footstep_carpet_002"],
    tree: ["footstep_wood_001"],
    crash: ["doorClose_1", "doorClose_3"],
    nut: ["drop_003"],
  },
  slidePuzzle: {
    stop: ["impactWood_heavy_000", "impactWood_heavy_003"],
    slide: ["footstep_carpet_004"],
  },
  snake: {
    bite: ["footstep_snow_001", "footstep_snow_003"],
    crash: ["impactPunch_medium_004"],
  },
  solitaire: {
    place: ["card-place-1", "card-place-2"],
    draw: ["card-slide-2", "card-slide-3", "card-slide-5"],
    flip: ["card-slide-4"],
    shuffle: ["card-shuffle"],
    recycle: ["card-fan-1"],
    undo: ["card-shove-3"],
  },
  spattoGiri: {
    slash: ["knifeSlice", "knifeSlice2"],
    chop: ["chop"],
    draw: ["drawKnife3"],
    drop: ["impactSoft_heavy_003"],
    boom: ["impactPunch_medium_001"],
  },
  starShooter: {
    blast: ["impactMining_000", "impactMining_003"],
    shield: ["glass_004"],
  },
  towerStack: {
    concrete: ["impactMining_002", "impactMining_004"],
    floor: ["footstep_concrete_001", "footstep_concrete_003"],
    fall: ["impactPlate_heavy_002"],
  },
  tsuriZanmai: {
    reel: ["toggle_003"],
    flap: ["cloth1"],
  },
  roulette: {
    peg: ["select_005", "select_006"],
  },
  teamSplit: {
    deal: ["card-place-4"],
  },
};

// これより長い素材は切り、終わりをなめらかに消す（秒）
const MAX_SECONDS = 0.6;
const LONG_SECONDS = { shuffle: 1.4, recycle: 0.9, sweep: 0.8, bowl: 0.8 };

const sourceDir = process.argv[2];
if (!sourceDir) {
  console.error("使い方: node scripts/convert-sounds.mjs <素材のフォルダ>");
  process.exit(1);
}

function toWav(samples, sampleRate) {
  const buffer = Buffer.alloc(44 + samples.length * 2);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + samples.length * 2, 4);
  buffer.write("WAVEfmt ", 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((value, i) => buffer.writeInt16LE(Math.round(value * 32767), 44 + i * 2));
  return buffer;
}

const browser = await chromium.launch();
const page = await browser.newPage();
let total = 0;
const jobs = Object.entries(SOUNDS).flatMap(([game, sounds]) =>
  Object.entries(sounds).flatMap(([name, files]) => files.map((file, i) => ({ game, name, file, number: i + 1 }))),
);
for (const { game, name, file, number } of jobs) {
  const maxSeconds = LONG_SECONDS[name] ?? MAX_SECONDS;
  const base64 = (await readFile(path.join(sourceDir, `${file}.ogg`))).toString("base64");
  const { samples, sampleRate } = await page.evaluate(
    async ({ base64, maxSeconds }) => {
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const audio = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytes.buffer);
      const channels = Array.from({ length: audio.numberOfChannels }, (_, i) => audio.getChannelData(i));
      const mono = Array.from(channels[0], (_, i) => channels.reduce((sum, c) => sum + c[i], 0) / channels.length);
      const peak = mono.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
      const start = Math.max(0, mono.findIndex((v) => Math.abs(v) > peak * 0.02) - 40);
      const end = mono.findLastIndex((v) => Math.abs(v) > peak * 0.003) + 1;
      const cut = mono.slice(start, Math.min(end, start + maxSeconds * audio.sampleRate));
      const fade = Math.floor(cut.length * 0.25);
      const samples = cut.map((v, i) => (v / peak) * 0.9 * Math.min(1, (cut.length - i) / fade));
      return { samples, sampleRate: audio.sampleRate };
    },
    { base64, maxSeconds },
  );
  const wav = toWav(samples, sampleRate);
  await mkdir(path.join("public/sounds", game), { recursive: true });
  await writeFile(path.join("public/sounds", game, `${name}-${number}.wav`), wav);
  total += wav.length;
}
console.log(`${jobs.length} 個、合計 ${(total / 1024).toFixed(0)}KB`);
await browser.close();
