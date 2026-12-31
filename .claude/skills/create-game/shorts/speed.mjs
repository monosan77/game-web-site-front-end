// スピードの紹介動画: 出せる札を次々に見つけて出し、相手より先に出し切る
// 出せる札は、画面の読み上げ用の名前（台札・手札）から見つける（ゲームのコードは書き換えない）
export const slug = "speed";
export const title = "スピード";
export const catchCopy = "先に出し切れ！早い者勝ち";
export const hook = "相手より先に<br>出し切れ！";
export const takes = 3;
export const playSeconds = 22;
export const bgm = { style: "chase" };

// スコアの行を消して、盤を大きく見せる
export const css = `main .flex.items-stretch.gap-3 { display: none !important; }`;

const SLOTS = '[data-testid="speed-slot"]';

// 今の盤面を読む。moves は出せる手札の位置、chain はその札を出したあとに続けて出せる手札の数
export const read = (page) =>
  page.evaluate(() => {
    const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
    const rankOf = (element) => RANKS.indexOf(/の([AJQK]|\d+)$/.exec(element.getAttribute("aria-label") ?? "")?.[1]);
    const board = document.querySelector('[data-testid="speed-board"]');
    if (!board) return null;
    const near = (a, b) => a >= 0 && b >= 0 && [1, 12].includes(Math.abs(a - b));
    const piles = [...document.querySelectorAll('[data-testid="speed-pile"]')].map(rankOf);
    const hand = [...document.querySelectorAll('[data-testid="speed-slot"]')].map(rankOf);
    const moves = hand.flatMap((rank, slot) =>
      piles.some((top) => near(rank, top))
        ? [{ slot, chain: hand.filter((other, i) => i !== slot && near(other, rank)).length }]
        : [],
    );
    const left = (id) => Number(document.querySelector(`[data-testid="speed-${id}-left"]`)?.textContent);
    return { phase: board.dataset.phase, piles, hand, moves, player: left("player"), rival: left("rival") };
  });

export const press = (page, slot) => page.locator(SLOTS).nth(slot).dispatchEvent("pointerdown", { isPrimary: true, button: 0 });

// done(盤面) が true になるまで、gap ミリ秒おきに出せる札を出し続ける。勝ったら次の相手へ進む
export async function playUntil(page, done, { gap = 260, until = Date.now() + 150000, onPlay = () => {} } = {}) {
  while (Date.now() < until) {
    const now = await read(page);
    if (!now || done(now)) return now;
    if (now.phase === "won" || now.phase === "lost") {
      await page.waitForTimeout(900);
      await page.getByRole("button", { name: /^次は|^もう一度勝負/ }).click();
      continue;
    }
    if (now.phase === "playing" && now.moves.length > 0) {
      const best = now.moves.reduce((a, b) => (b.chain > a.chain ? b : a));
      await press(page, best.slot);
      onPlay(now);
      await page.waitForTimeout(gap);
    } else await page.waitForTimeout(40);
  }
  return null;
}

// 録画の前に、4人目まで勝ち進み、残りが少なくなるところまで進めておく（最後の追い込みと勝ちを映す）
export async function prepare(page) {
  await page.getByRole("button", { name: "スタート", exact: true }).click();
  let wins = 0;
  for (; wins < 3; wins++) {
    await playUntil(page, (now) => now.phase === "won", { gap: 235 });
    await page.getByRole("button", { name: /^次は/ }).click();
  }
  await playUntil(page, (now) => now.phase === "playing" && now.player <= 17, { gap: 235 });
}

export async function play(page, { until, mark }) {
  let count = 0;
  let wins = 0;
  while (Date.now() < until - 400) {
    const now = await playUntil(page, (state) => state.phase === "won" || state.phase === "over", {
      gap: 620,
      until: until - 400,
      onPlay: () => mark(++count % 5 === 0 ? "big" : "small"),
    });
    if (now?.phase !== "won") break;
    wins++;
    mark("big");
    await page.waitForTimeout(1300);
    if (Date.now() > until - 2500) break;
    await page.getByRole("button", { name: /^次は/ }).click();
  }
  await page.waitForTimeout(Math.max(0, until - Date.now()));
  // 勝つところが映っている回を選ぶ
  return { score: count + wins * 20, note: `${count}枚、勝ち ${wins}回` };
}
