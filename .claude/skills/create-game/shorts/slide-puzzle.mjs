// スライドパズルの紹介動画: バラバラの3×3の絵を、パネルをすべらせて元に戻し、朝焼けの山と湖の絵が完成する
// 盤は画面の data-board から読み、最短の手順（A*）で解く。人が考えているように見えるよう、ときどき間を空ける
export const slug = "slide-puzzle";
export const title = "スライドパズル";
export const catchCopy = "すべらせて、絵を完成させよう";
export const hook = "バラバラの絵、<br>元に戻せる？";
export const takes = 2;
export const playSeconds = 18;
// じっくり考えて解くパズルなので、落ち着いた calm
export const bgm = { style: "calm" };

// そろったあとのゲームオーバーの画面が録画に映らないよう、撮影のときだけ結果を長く見せる
export const patches = [
  {
    file: "src/app/play/[slug]/_games/slidePuzzle/constants.ts",
    find: "export const GAME_OVER_DELAY_MS = 2600;",
    replace: "export const GAME_OVER_DELAY_MS = 60000;",
  },
];

export const css = `main .flex.items-stretch.gap-3 { display: none !important; }`;

const N = 3;
const readBoard = async (page) =>
  (await page.locator("[data-board]").first().getAttribute("data-board")).split(",").map(Number);

// 3×3 を A* で解く（押すマスの順）
function solve(board) {
  const goal = "1,2,3,4,5,6,7,8,0";
  const h = (b) =>
    b.reduce((s, v, i) => (v ? s + Math.abs(Math.floor(i / N) - Math.floor((v - 1) / N)) + Math.abs((i % N) - ((v - 1) % N)) : s), 0);
  const open = [[h(board), 0, board, []]];
  const seen = new Set([board.join(",")]);
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]);
    const [, g, b, path] = open.shift();
    if (b.join(",") === goal) return path;
    const z = b.indexOf(0);
    const r = Math.floor(z / N);
    const c = z % N;
    for (const t of [r > 0 && z - N, r < N - 1 && z + N, c > 0 && z - 1, c < N - 1 && z + 1]) {
      if (t === false) continue;
      const x = b.slice();
      x[z] = x[t];
      x[t] = 0;
      const k = x.join(",");
      if (seen.has(k)) continue;
      seen.add(k);
      open.push([g + 1 + h(x), g + 1, x, [...path, t]]);
    }
  }
  return [];
}

let plan = [];

// 解くのに 20〜24 手かかる盤になるまで混ぜ直し（4×4 を選んでから 3×3 に戻すと、混ぜ直される）、始める（録画の最初から動かす）
// 開き直すと css が外れるので、開き直さない
export async function prepare(page) {
  await page.getByRole("button", { name: "スタート", exact: true }).waitFor();
  for (let i = 0; i < 40; i++) {
    await page.getByRole("button", { name: /^4×4/ }).click();
    await page.getByRole("button", { name: /^3×3/ }).click();
    await page.waitForTimeout(80);
    plan = solve(await readBoard(page));
    if (plan.length >= 20 && plan.length <= 24) break;
  }
  await page.getByRole("button", { name: "スタート", exact: true }).click();
  await page.waitForTimeout(500);
}

export async function play(page, { until, mark }) {
  let best = 0;
  let solved = false;
  for (let i = 0; i < plan.length && Date.now() < until - 1500; i++) {
    await page.locator(`button[data-cell="${plan[i]}"]`).click();
    await page.waitForTimeout(i % 5 === 4 ? 1000 : 480);
    const board = await readBoard(page);
    const correct = board.filter((v, k) => v !== 0 && v === k + 1).length;
    if ((await page.locator("[data-board]").first().getAttribute("data-phase")) === "clear") {
      solved = true;
      mark("big");
      break;
    }
    if (correct > best) {
      best = correct;
      mark("small");
    }
  }
  await page.waitForTimeout(Math.max(0, until - Date.now()));
  return { score: solved ? 10 : 0, note: `${plan.length}手${solved ? "でそろえた" : "（そろわなかった）"}` };
}
