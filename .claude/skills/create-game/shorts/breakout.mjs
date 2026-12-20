// ブロック崩しの紹介動画: ステージ3（爆弾や硬いブロックのあるピラミッド）を、パドルでボールを追いながら崩していく
// 画面の色からボール（白）の位置を読んでパドルを動かす
export const slug = "breakout";
export const title = "ブロック崩し";
export const catchCopy = "爆弾でまとめて壊せる";
export const takes = 3;
export const playSeconds = 20;
// BGM の曲調（calm・pop・drive）。ボールが飛び交い爆弾が弾けるので、ノリのある drive
export const bgm = { style: "drive" };

// 見どころの多いステージ3から始める（撮影のときだけ）
export const patches = [
  {
    file: "src/app/play/[slug]/_games/breakout/logic.ts",
    find: "      ...stageStart(1),",
    replace: "      ...stageStart(3),",
  },
];

// 盤面は画面の高さで幅を決めているので、縦長の画面だと小さくなる。撮影のときは、上下の帯に収まる幅まで広げる
export const css = `[class*="max-w-[calc((100dvh"] { max-width: 320px !important; }`;

// ボールの位置（盤面の幅に対する割合）。下の6割だけを見る（ブロックの白いツヤや得点の文字と見分けるため）
function ballX(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    const { width, height } = canvas;
    const top = Math.floor(height * 0.4);
    const data = canvas.getContext("2d").getImageData(0, top, width, height - top).data;
    let sum = 0;
    let n = 0;
    for (let i = 0; i < data.length; i += 8) {
      if (data[i] > 245 && data[i + 1] > 245 && data[i + 2] > 245) {
        sum += (i / 4) % width;
        n++;
      }
    }
    return n > 4 ? sum / n / width : null;
  });
}

const score = (page) =>
  page.evaluate(() => {
    const match = document.body.innerText.match(/スコア\s*([\d,]+)/);
    return match ? Number(match[1].replace(/,/g, "")) : 0;
  });

const OFFSETS = [0.05, -0.05, 0.03, -0.03];

async function follow(page, until) {
  const box = await page.locator("canvas").boundingBox();
  let lastLaunch = 0;
  while (Date.now() < until) {
    if (await page.locator('[role="dialog"]').count()) break;
    // ボールを落としたあとは、発射し直す（飛んでいる間に押しても何も起きない）
    if (Date.now() - lastLaunch > 600) {
      await page.keyboard.press("ArrowUp");
      lastLaunch = Date.now();
    }
    const x = await ballX(page);
    // パドルの真ん中で受けるとボールが真上に返り、同じところばかり当たる。少しずらして斜めに返す
    const offset = OFFSETS[Math.floor(Date.now() / 1500) % OFFSETS.length];
    if (x !== null) await page.mouse.move(box.x + box.width * (x + offset), box.y + box.height * 0.9);
    await page.waitForTimeout(15);
  }
}

// 発射して、少し崩しておく
export async function prepare(page) {
  const box = await page.locator("canvas").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.9);
  await page.keyboard.press("ArrowUp");
  await follow(page, Date.now() + 2000);
}

// 録画のあいだに取った点を点数にする
export async function play(page, { until, mark }) {
  const before = await score(page);
  // 爆弾などで一度に 100 点以上入ったら、大きい音を鳴らす（続けて鳴りすぎないよう 0.8 秒あける）
  let last = before;
  let lastMark = 0;
  const watch = setInterval(async () => {
    const now = await score(page).catch(() => last);
    if (now - last >= 100 && Date.now() - lastMark > 800) {
      mark("big");
      lastMark = Date.now();
    }
    last = now;
  }, 150);
  await follow(page, until);
  clearInterval(watch);
  const gained = (await score(page)) - before;
  return { score: gained, note: `${gained} 点` };
}
