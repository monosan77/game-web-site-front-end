// おぼえてタッチの紹介動画: 光ったマスを一瞬で覚えて、消えたらタッチ。面ごとに光るマスが増え、マス目も大きくなる
// 光ったマスは画面の data-pattern から読む（ゲームのコードは書き換えない）
export const slug = "oboete-touch";
export const title = "おぼえてタッチ";
export const catchCopy = "光ったマス、覚えられる？";
export const hook = "光ったマス、<br>覚えられる？";
export const takes = 2;
export const playSeconds = 20;
// 集中して覚える脳トレなので、落ち着いた calm
export const bgm = { style: "calm" };

export const css = `main .flex.items-stretch.gap-3 { display: none !important; }`;

const board = (page) => page.locator("[data-phase]").first();

// 1面を解く。光っている間に覚え、消えたら人がさがすような間でタッチする
async function stage(page, pace, until) {
  let pattern = "";
  while (Date.now() < until) {
    pattern = (await board(page).getAttribute("data-pattern")) ?? "";
    if (pattern) break;
    await page.waitForTimeout(25);
  }
  if (!pattern) return null;
  const cells = pattern.split(",").map(Number);
  while ((await board(page).getAttribute("data-phase")) !== "input" && Date.now() < until) await page.waitForTimeout(25);
  for (const cell of cells.sort(() => Math.random() - 0.5)) {
    if (Date.now() > until) return null;
    await page.waitForTimeout(pace * (0.7 + Math.random() * 0.6));
    await page.getByRole("button", { name: `マス ${cell + 1}`, exact: true }).click();
  }
  return cells.length;
}

// 録画の前に4面まで進めておく（最初から 4×4 のマス目で、光るマスが多い）
export async function prepare(page) {
  await page.getByRole("button", { name: "スタート", exact: true }).click();
  for (let i = 0; i < 3; i++) await stage(page, 20, Date.now() + 15000);
}

export async function play(page, { until, mark }) {
  let stages = 0;
  let size = 0;
  let grew = 0;
  while (Date.now() < until - 800) {
    const lit = await stage(page, 230, until - 800);
    if (lit === null) break;
    stages++;
    const cells = await page.locator('button[aria-label^="マス "]').count();
    if (size && cells > size) {
      grew++;
      mark("big");
    } else mark("small");
    size = cells;
  }
  await page.waitForTimeout(Math.max(0, until - Date.now()));
  return { score: stages + grew * 2, note: `${stages}面クリア、マス目が大きくなった ${grew}回` };
}
