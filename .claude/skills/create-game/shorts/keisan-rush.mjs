// 計算ラッシュの紹介動画: テンポよく計算を解いて連続正解を伸ばし、レベルが上がって新しい種類の問題が出てくる
// 問題は画面の data-problem から読み、キーパッドを指で押すように押す（ゲームのコードは書き換えない）
export const slug = "keisan-rush";
export const title = "計算ラッシュ";
export const catchCopy = "60秒で何問解ける？";
export const hook = "60秒で、<br>何問解ける？";
export const takes = 2;
export const playSeconds = 20;
// テンポよく解いていくので、ノリのある drive
export const bgm = { style: "drive" };

// スコアの行と、キーパッドの下の説明を消し、キーを少し低くして、0 のキーまで下の帯の上に収める
export const css = `
  main .flex.items-stretch.gap-3 { display: none !important; }
  button[aria-label="1文字消す"] ~ *, div:has(> button[aria-label="1文字消す"]) + p { display: none !important; }
  button[aria-label="0"], button[aria-label="1文字消す"], button[aria-label="1"], button[aria-label="2"], button[aria-label="3"],
  button[aria-label="4"], button[aria-label="5"], button[aria-label="6"], button[aria-label="7"], button[aria-label="8"], button[aria-label="9"] {
    height: 44px !important; min-height: 0 !important;
  }
`;

const problem = (page) => page.locator("[data-phase]").first().getAttribute("data-problem");
const solve = (text) => Function(`return (${text.replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/")})`)();

// 1問解く。pace: 数字を押す間（ms）
async function answer(page, pace, until) {
  let text = "";
  while (!text && Date.now() < until) {
    text = (await problem(page)) ?? "";
    if (!text) await page.waitForTimeout(30);
  }
  if (!text) return false;
  await page.waitForTimeout(pace * 1.6);
  for (const digit of String(solve(text))) {
    await page.locator(`button[aria-label="${digit}"]`).click();
    await page.waitForTimeout(pace);
  }
  return true;
}

// 録画の前に、レベル3まで進めておく（最初からかけ算が出て、連続正解の倍率も付いている）
export async function prepare(page) {
  await page.getByRole("button", { name: "スタート", exact: true }).click();
  await page.waitForTimeout(3300);
  for (let i = 0; i < 11; i++) await answer(page, 40, Date.now() + 5000);
}

export async function play(page, { until, mark }) {
  let solved = 0;
  let levels = 0;
  while (Date.now() < until - 600) {
    const before = await page.getByText(/^Lv\.\d+$/).first().textContent().catch(() => "");
    if (!(await answer(page, 150, until - 600))) break;
    solved++;
    await page.waitForTimeout(140);
    const after = await page.getByText(/^Lv\.\d+$/).first().textContent().catch(() => "");
    if (after !== before) {
      levels++;
      mark("big");
    } else mark("small");
  }
  await page.waitForTimeout(Math.max(0, until - Date.now()));
  return { score: solved + levels * 3, note: `${solved}問正解、レベルアップ ${levels}回` };
}
