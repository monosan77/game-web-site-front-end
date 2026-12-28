// なかまはずれ探しの紹介動画: 似た漢字や絵の中から、1つだけ違うものをテンポよく見つけていく
// 答えは、画面のマスの中身を見くらべて見つける（ゲームのコードは書き換えない）
export const slug = "odd-one-out";
export const title = "なかまはずれ探し";
export const catchCopy = "1つだけ違うの、どれ？";
export const hook = "1つだけ違うの、<br>どれ？";
export const takes = 2;
export const playSeconds = 20;
// 見ている人も一緒に探せるよう、のんびりした pop
export const bgm = { style: "pop" };

// スコアの行を消して、盤を大きく見せる
export const css = `main .flex.items-stretch.gap-3 { display: none !important; }`;

const TILES = '[data-testid="odd-tiles"] > button';

// 今の問題のなかまはずれのマスを探す。次の問題を待っている間・始まっていないときは null
export const findOdd = (page) =>
  page.evaluate((selector) => {
    const tiles = [...document.querySelectorAll(selector)];
    if (tiles.length === 0 || tiles.some((tile) => tile.disabled || tile.className.includes("ring-emerald-500")))
      return null;
    const faces = tiles.map((tile) => tile.innerHTML);
    const cell = faces.findIndex((face) => faces.filter((other) => other === face).length === 1);
    return cell < 0 ? null : { cell, size: Math.sqrt(tiles.length), face: faces[cell], text: tiles[cell].textContent };
  }, TILES);

export async function waitOdd(page, until = Date.now() + 6000) {
  while (Date.now() < until) {
    const odd = await findOdd(page);
    if (odd) return odd;
    await page.waitForTimeout(30);
  }
  return null;
}

export const press = (page, cell) => page.locator(TILES).nth(cell).dispatchEvent("pointerdown", { isPrimary: true, button: 0 });

// 録画の前に、レベル3まで進めておく（最初からマスが多く、違いも細かい）
export async function prepare(page) {
  await page.getByRole("button", { name: "スタート", exact: true }).click();
  for (let i = 0; i < 6; i++) await press(page, (await waitOdd(page)).cell);
}

export async function play(page, { until, mark }) {
  let found = 0;
  let pictures = 0;
  while (Date.now() < until - 700) {
    const odd = await waitOdd(page, until - 700);
    if (!odd) break;
    // 見ている人も探せるだけの間をあける
    await page.waitForTimeout(Math.min(1250, Math.max(0, until - 700 - Date.now())));
    await press(page, odd.cell);
    found++;
    if (odd.face.includes("<svg")) pictures++;
    mark(found % 3 === 0 ? "big" : "small");
  }
  await page.waitForTimeout(Math.max(0, until - Date.now()));
  // 漢字と絵の両方が映っている回を選ぶ
  return { score: found + Math.min(pictures, 6), note: `${found}問、うち絵 ${pictures}問` };
}
