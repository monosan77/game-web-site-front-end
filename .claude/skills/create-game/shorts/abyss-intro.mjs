// 深淵の墓標の紹介動画 1本目「入口」: 潜る → 戦う → 拾う → 帰れば持ち帰れる → 欲張って倒れる → 墓標が残り、ほかの冒険者が見つける。
// 初めて見る人に、ゲームの決まりを1本で伝える（doc-repo の 07-sns/videos/README.md「深淵の墓標のシリーズ」）。
// 場面ごとに cut で暗転して、次の場面（階・場所・敵）を用意する。共通の部分（撮り方・自動操作）は _abyss.mjs。
// 最後の場面は、別の冒険者（ブラウザの記録を消して開き直す）として、倒れた冒険者の墓標を見つけて調べる。
import { css, diveTo, setupAdventurer, wait } from "./_abyss.mjs";

export { captionTop, css, endNote, path, patches, platform, slug, title, viewport } from "./_abyss.mjs";
export const catchCopy = "倒れた跡が、誰かの道しるべになる";
export const hook = "死んだら、墓標が残る。";
export const takes = 1;
// 暗めのダンジョンなので、しっとりした dusk。種は動画ごとに変え、シリーズで同じ曲にならないようにする
export const bgm = { style: "dusk", seed: "abyss-intro" };

export async function prepare(page) {
  await setupAdventurer(page, { name: "カイ", weapon: { floor: 8, rar: 3 } });
  await diveTo(page, 3);
  // 場面1: 広い部屋の真ん中で、骸骨とスライムに囲まれている
  await page.evaluate(() => {
    const A = window.__abyss,
      B = window.__bot;
    const s = B.openSpot([A.portal, ...A.chests]);
    B.moveTo(s.x, s.y);
    B.clearFoes(400);
  });
  await wait(page, 2.6);
  await page.evaluate(() => window.__bot.spawn(4, 52, { types: ["skel", "slime", "skel", "bat"] }));
  await wait(page, 0.4);
}

export async function play(page, { mark, caption, cut }) {
  const ev = (fn, arg) => page.evaluate(fn, arg);
  // うまくいかなかった動き（歩いて着かなかった など）。多い回は選ばれないようにする
  const fails = [];
  const check = (ok, what) => ok || fails.push(what);

  // 1. 潜って、戦う
  caption("地下へ潜って、戦う", 2.8);
  await ev(() => window.__bot.fight(3200, { noLoot: true }));
  await ev(() => window.__bot.spawn(3, 60, { types: ["skel", "skel", "slime"] }));
  await ev(() => window.__bot.fight(1800, { noLoot: true }));

  // 2. 宝箱を開けて、金と武器を拾う
  await cut(async () => {
    await ev(() => {
      const A = window.__abyss,
        B = window.__bot;
      const c = A.chests.find((o) => !o.open);
      B.moveTo(c.x - 40, c.y + 6);
      B.clearFoes(400);
      B.tidy();
      A.P.gold = 260;
      window.__chest = c;
    });
    await wait(page, 0.6);
  });
  caption("宝箱から、金と武器", 2.6);
  check(await ev(() => window.__bot.go(window.__chest.x, window.__chest.y, { near: 14 })), "宝箱に着かない");
  await ev(() => window.__bot.press("e"));
  mark("small");
  check(await ev(() => window.__chest.open), "宝箱が開かない");
  await wait(page, 0.9);
  await ev(() => {
    const it = window.__abyss.items[window.__abyss.items.length - 1];
    return it && window.__bot.go(it.x, it.y, { near: 6, timeout: 1500 });
  });
  await wait(page, 0.8);

  // 3. 帰還の輪から地上へ。持ち帰った物は自分の物
  await cut(async () => {
    await ev(() => {
      const A = window.__abyss,
        B = window.__bot;
      B.moveTo(A.portal.x - 36, A.portal.y);
      B.clearFoes(400);
      B.tidy();
    });
    await wait(page, 0.6);
  });
  caption("帰還の輪で帰れば、持ち帰れる", 2.8);
  check(await ev(() => window.__bot.go(window.__abyss.portal.x, window.__abyss.portal.y, { near: 10 })), "帰還の輪に着かない");
  await ev(() => window.__bot.press("e"));
  await wait(page, 0.8);
  await ev(() => window.__bot.press("e"));
  mark("small");
  check(await ev(() => window.__abyss.mode === "home"), "地上へ戻れない");
  await wait(page, 1.9);

  // 4. 欲張って深く潜り、倒れる
  await cut(async () => {
    await page.locator('#panel button[data-a="base"]').click();
    await diveTo(page, 23);
    await ev(() => {
      const A = window.__abyss,
        B = window.__bot;
      const s = B.openSpot([A.portal, A.stairs]);
      B.moveTo(s.x, s.y);
      B.clearFoes(400);
      B.tidy({ r: 90 });
      A.P.gold = 380;
      A.P.bag.push(A.makeWeapon(23, 3));
      A.P.hp = 2;
      A.save.cheats.god = false;
      A.save.cheats.oneshot = false;
    });
    await wait(page, 2.4);
    await ev(() => window.__bot.spawn(5, 50, { elite: true }));
  });
  caption("欲張って、もっと深く…", 2.6);
  await ev(() => window.__bot.fight(5000, { until: () => window.__abyss.mode !== "play" }));
  if (!check((await ev(() => window.__abyss.mode)) !== "play", "敵に倒されない")) await ev(() => window.__abyss.die());
  mark("toll");
  await page.locator('#panel button[data-a="grave"]').waitFor({ timeout: 5000 });
  caption("倒れたら、墓標が残る", 3);
  await wait(page, 0.9);
  // 一言は「この先　溶岩　逃げろ」
  for (const [k, i] of [[0, 0], [1, 8], [2, 2]]) {
    await page.locator(`#panel button[data-a="ep"][data-k="${k}"][data-i="${i}"]`).click();
    await wait(page, 0.35);
  }
  await wait(page, 1.1);

  // 5. ほかの冒険者が、その墓標を見つける
  await cut(async () => {
    await page.locator('#panel button[data-a="grave"]').click();
    // 墓標がサーバーに届くのを待つ
    await page.waitForFunction(() => window.__abyss.save.graves.some((g) => g.sid), null, { timeout: 8000 });
    await page.evaluate(() => localStorage.removeItem("pikopla-abyss-v1"));
    await page.reload();
    await page.waitForLoadState("load");
    await wait(page, 2);
    await page.addStyleTag({ content: css + "nextjs-portal { display: none !important; }" });
    await setupAdventurer(page, { weapon: { floor: 20, rar: 2 } });
    await diveTo(page, 23);
    await page.waitForFunction(
      () => window.__abyss.tombs.some((t) => t.real && t.name === "カイ" && !t.taken),
      null,
      { timeout: 8000 },
    );
    await ev(() => {
      const A = window.__abyss,
        B = window.__bot;
      const t = A.tombs.find((o) => o.real && o.name === "カイ" && !o.taken);
      window.__tomb = t;
      B.moveTo(t.x - 34, t.y + 4);
      B.clearFoes(400);
      B.tidy({ keep: t });
    });
    await wait(page, 2.4);
  });
  caption("その墓標は、ほかの冒険者の深淵に", 3);
  check(await ev(() => window.__bot.go(window.__tomb.x, window.__tomb.y, { near: 12 })), "墓標に着かない");
  await wait(page, 0.3);
  await ev(() => window.__bot.press("e"));
  await wait(page, 0.9);
  check(await ev(() => document.querySelector("#card").textContent.includes("カイ の墓標")), "墓標のカードが出ない");
  mark("big");
  caption("遺品は、見つけた人のものに", 2.6);
  await wait(page, 2.6);
  return { score: -fails.length, note: fails.length ? fails.join("・") : "すべてうまくいった" };
}
