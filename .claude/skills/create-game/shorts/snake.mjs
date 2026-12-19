// スネークの紹介動画: 体と壁をよけながらリンゴを食べ続け、どんどん長くなる
// 画面の色から、リンゴ（赤）・頭（白目）・通れないマス（体の緑・障害物の灰色・予告のオレンジ）を読んで動かす
// （ゲームのコードは書き換えない）
export const slug = "snake";
export const title = "スネーク";
export const catchCopy = "どこまで長くなれる？";
export const takes = 3;
export const playSeconds = 20;
// BGM の曲調（calm・pop・drive）。のんびり長くなっていくので、明るい pop
export const bgm = { style: "pop" };

const GRID = 22;

function locate(page) {
  return page.evaluate((GRID) => {
    const canvas = document.querySelector("canvas");
    const { width, height } = canvas;
    const data = canvas.getContext("2d").getImageData(0, 0, width, height).data;
    const cell = width / GRID;
    let ax = 0, ay = 0, an = 0, ex = 0, ey = 0, en = 0;
    for (let y = 0; y < height; y += 3) {
      for (let x = 0; x < width; x += 3) {
        const i = (y * width + x) * 4;
        const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
        if (r > 200 && g < 90 && b < 90) { ax += x; ay += y; an++; }
        if (r > 245 && g > 245 && b > 245) { ex += x; ey += y; en++; }
      }
    }
    const body = [];
    for (let cy = 0; cy < GRID; cy++) {
      for (let cx = 0; cx < GRID; cx++) {
        for (const [dx, dy] of [[0.5, 0.5], [0.3, 0.5], [0.7, 0.5], [0.5, 0.3], [0.5, 0.7]]) {
          const i = (Math.floor((cy + dy) * cell) * width + Math.floor((cx + dx) * cell)) * 4;
          const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
          const snake = g > 120 && r < 120 && b < 170;
          // 障害物（灰色）と、出現の予告（オレンジの枠）
          const obstacle = r > 40 && r < 170 && b > r && Math.abs(g - r) < 30;
          const warning = r > 200 && g > 100 && g < 190 && b < 100;
          if (snake || obstacle || warning) { body.push(cy * GRID + cx); break; }
        }
      }
    }
    const toCell = (v, n) => Math.floor(v / n / cell);
    return {
      apple: an ? { x: toCell(ax, an), y: toCell(ay, an) } : null,
      head: en ? { x: toCell(ex, en), y: toCell(ey, en) } : null,
      body,
      over: document.querySelector('[role="dialog"]') !== null,
    };
  }, GRID);
}

const KEYS = { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" };
const OPPOSITE = { up: "down", down: "up", left: "right", right: "left" };
const VECTORS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

// リンゴに近づく向きを選ぶ。壁・体のあるマス（できれば2マス先まで）へは進まない
async function chase(page, until, state) {
  while (Date.now() < until) {
    const { apple, head, body, over } = await locate(page);
    if (over) {
      state.over = true;
      break;
    }
    if (apple && head) {
      const blocked = new Set(body);
      const free = (d, k = 1) => {
        const x = head.x + VECTORS[d][0] * k;
        const y = head.y + VECTORS[d][1] * k;
        return x >= 0 && y >= 0 && x < GRID && y < GRID && !blocked.has(y * GRID + x);
      };
      const turns = Object.keys(VECTORS).filter((d) => d !== OPPOSITE[state.dir]);
      const safe = turns.filter((d) => free(d) && free(d, 2));
      const pool = safe.length ? safe : turns.filter((d) => free(d));
      const dist = (d) => Math.abs(apple.x - head.x - VECTORS[d][0]) + Math.abs(apple.y - head.y - VECTORS[d][1]);
      pool.sort((a, b) => dist(a) - dist(b) || (a === state.dir ? -1 : 1));
      const want = pool[0];
      if (want && want !== state.dir) {
        await page.keyboard.press(KEYS[want]);
        state.dir = want;
      }
    }
    await page.waitForTimeout(20);
  }
}

// 体の長さ（画面の「長さ N」）
const length = (page) =>
  page.evaluate(() => Number(document.body.innerText.match(/長さ\s*(\d+)/)?.[1] ?? 0));

const state = { dir: "right", over: false };

// 録画の前に30秒ほど食べて、体を伸ばしておく
export async function prepare(page) {
  state.dir = "right";
  state.over = false;
  await page.keyboard.press("ArrowRight");
  await chase(page, Date.now() + 30000, state);
}

// 最後の体の長さを点数にする。ぶつかった回は、ゲームオーバーの画面が映るので選ばれないようにする
export async function play(page, { until, mark }) {
  // リンゴを食べて長くなるたびに、小さい音を鳴らす
  let last = await length(page);
  const watch = setInterval(async () => {
    const n = await length(page).catch(() => last);
    if (n > last) mark("small");
    last = n;
  }, 200);
  await chase(page, until, state);
  clearInterval(watch);
  const n = await length(page);
  return { score: state.over ? n - 100 : n, note: `長さ ${n}${state.over ? "、ぶつかった" : ""}` };
}
