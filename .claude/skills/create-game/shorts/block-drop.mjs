// ブロックドロップの紹介動画: 右端の1列を空けて積み、棒のブロックで4ライン消しを何回も決める
export const slug = "block-drop";
export const title = "ブロックドロップ";
export const catchCopy = "4ライン同時消しが気持ちいい";
export const takes = 3;
export const playSeconds = 20;
// BGM の曲調（calm・pop・drive）。テンポよく積んで消していくので、ノリのある drive
export const bgm = { style: "drive" };

// 撮影のときだけ、ゲームの状態とロジックを window.__bd から読めるようにする
export const patches = [
  {
    file: "src/app/play/[slug]/_games/blockDrop/useBlockDrop.ts",
    find: "    gameRef.current = createInitialState();\n  }",
    replace:
      "    gameRef.current = createInitialState();\n  }\n  // eslint-disable-next-line\n  (window as any).__bd = { get: () => gameRef.current, rotate, move, dropPosition, pieceCells };",
  },
  {
    file: "src/app/play/[slug]/_games/blockDrop/useBlockDrop.ts",
    find: "import {\n  createInitialState,\n  hardDrop,",
    replace: "import {\n  dropPosition,\n  pieceCells,\n  createInitialState,\n  hardDrop,",
  },
];

// 置き方を全部試して、穴が少なく平らで、右端の1列を棒のブロック用に空けておく置き方を選ぶ
function plan(page, allowWell = false) {
  return page.evaluate((allowWell) => {
    const { get, rotate, move, dropPosition, pieceCells } = window.__bd;
    const state = get();
    if (!state || !state.active || state.over) return null;
    const W = 10;
    let best = null;
    for (let r = 0; r < 4; r++) {
      let s = state;
      let ok = true;
      for (let i = 0; i < r; i++) {
        const res = rotate(s, 1);
        if (!res.rotated) { ok = false; break; }
        s = res.state;
      }
      if (!ok) continue;
      for (let dx = -9; dx <= 9; dx++) {
        let t = s;
        let moved = true;
        for (let i = 0; i < Math.abs(dx); i++) {
          const res = move(t, Math.sign(dx));
          if (!res.moved) { moved = false; break; }
          t = res.state;
        }
        if (!moved) continue;
        const b = t.board.map((row) => [...row]);
        const placed = pieceCells(dropPosition(t.board, t.active));
        for (const c of placed) b[c.y][c.x] = "X";
        let lines = 0;
        const rows = b.filter((row) => {
          const full = row.every((v) => v !== null);
          if (full) lines++;
          return !full;
        });
        const heights = [];
        let holes = 0;
        for (let x = 0; x < W; x++) {
          let top = -1;
          for (let y = 0; y < rows.length; y++) {
            if (rows[y][x] !== null) { if (top < 0) top = y; } else if (top >= 0) holes++;
          }
          heights.push(top < 0 ? 0 : rows.length - top);
        }
        let bump = 0;
        for (let x = 0; x < W - 2; x++) bump += Math.abs(heights[x] - heights[x + 1]);
        // 右端以外にできる、1列だけ深い溝を嫌う
        let deep = 0;
        for (let x = 0; x < W - 1; x++) {
          const left = x === 0 ? 99 : heights[x - 1];
          const right = x === W - 2 ? 99 : heights[x + 1];
          if (Math.min(left, right) - heights[x] > 2) deep += Math.min(left, right) - heights[x];
        }
        const well = placed.some((c) => c.x === W - 1);
        // 溝（右端）に入れるのは、4ライン消しになるときだけ
        if (well && lines < 4 && !allowWell) continue;
        const score =
          -holes * 8 - bump * 1.2 - deep * 2 - (well && lines < 4 ? 30 : 0) + (lines >= 4 ? 100 : -lines * 3) -
          Math.max(...heights) * 0.8;
        if (!best || score > best.score) best = { score, r, dx };
      }
    }
    return best;
  }, allowWell);
}

// 今のブロック・ホールド・溝の準備ができているか（下から4段が、右端以外すべて埋まっている）・積んだ高さ
function status(page) {
  return page.evaluate(() => {
    const s = window.__bd.get();
    let ready = 0;
    for (let y = s.board.length - 1; y >= 0; y--) {
      const row = s.board[y];
      if (row.slice(0, 9).every((v) => v !== null) && row[9] === null) ready++;
      else break;
    }
    const top = s.board.findIndex((row) => row.some((v) => v !== null));
    return {
      type: s.active?.type ?? null,
      hold: s.hold,
      holdUsed: s.holdUsed,
      wellReady: ready >= 4,
      height: top < 0 ? 0 : s.board.length - top,
      lines: s.lines,
      over: s.over,
    };
  });
}

// 1個置く。gap は操作の間（ms）。見せるときは少しゆっくり動かす
async function placeOne(page, gap) {
  const st = await status(page);
  if (st.over || !st.type) return page.waitForTimeout(100);
  // 棒のブロックは、溝の準備ができるまでホールドで取っておく。準備ができたら取り出す
  const swap =
    !st.holdUsed &&
    ((st.type === "I" && !st.wellReady && st.hold !== "I") || (st.type !== "I" && st.hold === "I" && st.wellReady));
  if (swap) {
    await page.keyboard.press("c");
    await page.waitForTimeout(gap * 2);
  }
  const best = (await plan(page)) ?? (await plan(page, true));
  if (!best) return page.waitForTimeout(100);
  for (let k = 0; k < best.r; k++) {
    await page.keyboard.press("ArrowUp");
    await page.waitForTimeout(gap);
  }
  for (let k = 0; k < Math.abs(best.dx); k++) {
    await page.keyboard.press(best.dx < 0 ? "ArrowLeft" : "ArrowRight");
    await page.waitForTimeout(gap);
  }
  await page.keyboard.press(" ");
  await page.waitForTimeout(gap * 3);
}

// 録画の前に、右端を空けて積んでおく。最初の4ライン消しは録画に入れたいので、溝の準備ができたら止める
export async function prepare(page) {
  await page.keyboard.press("ArrowLeft");
  await page.waitForTimeout(200);
  for (let i = 0; i < 40; i++) {
    const st = await status(page);
    if (st.height >= 8 || st.wellReady) break;
    await placeOne(page, 25);
  }
  await page.waitForTimeout(500);
}

// 4ライン消しの回数を点数にする。ゲームオーバーの画面が映らないよう、積み上がりすぎたら切り上げる
export async function play(page, { until, mark }) {
  let fourLines = 0;
  let { lines } = await status(page);
  while (Date.now() < until) {
    await placeOne(page, 55);
    const st = await status(page);
    if (st.lines - lines >= 4) {
      fourLines++;
      mark("big");
    } else if (st.lines > lines) mark("small");
    lines = st.lines;
    if (st.over || st.height >= 14) break;
  }
  return { score: fourLines, note: `4ライン消し ${fourLines} 回` };
}
