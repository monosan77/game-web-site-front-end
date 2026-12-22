// ことばさがしの紹介動画: かくれた言葉を次々になぞって見つけ、面をクリアして、ななめの言葉が入る大きいマス目へ進む
// 言葉の位置は、patches で window.__ks に出した盤から読む（動画のときだけ。撮り終わったら元に戻る）
export const slug = "kotoba-sagashi";
export const title = "ことばさがし";
export const catchCopy = "かくれた言葉、見つかる？";
export const hook = "かくれた言葉、<br>いくつ見つかる？";
export const takes = 2;
export const playSeconds = 20;
// じっくり探す脳トレなので、落ち着いた曲調
export const bgm = { style: "calm" };

// さがす言葉の一覧が下の帯に隠れないよう、スコアの行を消し、盤を少し小さくして上に詰める。
// 盤の下の「マウスでなぞる」の説明も、スマホの画面として見せるので消す
export const css = `
  main .flex.items-stretch.gap-3, main span.text-xs.text-muted-foreground.font-normal { display: none !important; }
  div:has(> div > [data-phase]) { max-width: 296px !important; }
  ul[aria-label="さがす言葉"] { width: 328px; margin-left: -16px; }
`;

export const patches = [
  {
    file: "src/app/play/[slug]/_games/kotobaSagashi/KotobaSagashiGame.tsx",
    find: "  const size = board.size;",
    replace:
      '  if (typeof window !== "undefined") Object.assign(window, { __ks: { phase, stage, found, words: board.words, size: board.size, theme: board.theme } });\n  const size = board.size;',
  },
];

const read = (page) => page.evaluate(() => window.__ks);

async function center(page, { row, col }) {
  const box = await page.locator(`[data-cell="${row},${col}"]`).boundingBox();
  return [box.x + box.width / 2, box.y + box.height / 2];
}

// 言葉を1つ、指でなぞるように、始まりから終わりまで動かす
async function trace(page, word, ms) {
  const [ax, ay] = await center(page, word.start);
  const [bx, by] = await center(page, word.end);
  await page.mouse.move(ax, ay);
  await page.mouse.down();
  const startedAt = Date.now();
  for (let t = 0; t < 1; ) {
    t = Math.min(1, (Date.now() - startedAt) / ms);
    await page.mouse.move(ax + (bx - ax) * t, ay + (by - ay) * t);
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(60);
  await page.mouse.up();
}

const left = (state) => state.words.filter((w) => !state.found.includes(w.word));
const diagonal = (w) => w.start.row !== w.end.row && w.start.col !== w.end.col;

async function clearStage(page) {
  const { stage } = await read(page);
  for (const word of left(await read(page))) await trace(page, word, 60);
  await page.waitForFunction((stage) => window.__ks.stage > stage && window.__ks.phase === "playing", stage);
}

// 録画の前に3面まで進め、残り3語にしておく（最初の数秒でクリアまで見せるため）
export async function prepare(page) {
  await page.getByRole("button", { name: "スタート", exact: true }).click();
  await clearStage(page);
  await clearStage(page);
  for (const word of left(await read(page)).slice(0, -3)) await trace(page, word, 60);
  await page.waitForTimeout(1200);
}

export async function play(page, { until, mark }) {
  let words = 0;
  let clears = 0;
  let diagonals = 0;
  while (Date.now() < until - 1400) {
    const state = await read(page);
    if (state.phase !== "playing") {
      await page.waitForTimeout(50);
      continue;
    }
    // ななめの言葉を先に見せる
    const rest = left(state).sort((a, b) => Number(diagonal(b)) - Number(diagonal(a)));
    const word = rest[0];
    await page.waitForTimeout(350);
    await trace(page, word, 170 * [...word.word].length);
    await page.waitForTimeout(80);
    const after = await read(page);
    if (after.stage !== state.stage || after.found.length > state.found.length) {
      words++;
      if (diagonal(word)) diagonals++;
    }
    if (after.phase === "clear") {
      clears++;
      mark("big");
    } else mark("small");
  }
  await page.waitForTimeout(Math.max(0, until - Date.now()));
  return { score: words + clears * 5 + diagonals, note: `${words}語（ななめ ${diagonals}）、クリア ${clears}回` };
}
