// 深淵の墓標の紹介動画 4本目「武器を集めて鍛える」: エリートを倒すと伝説の武器が出て、拠点で +10 まで強化し、
// その武器で深淵の眼（地下50階のボス）を倒す。やり込みたい人に、長く遊べることを伝える
// （doc-repo の 07-sns/videos/README.md「深淵の墓標のシリーズ」）。
//
// 伝説の武器は、確認用モードのキー（L）と同じ関数で、倒したエリートの場所に落とす。ボスは確認用モードの「一撃で倒す」
// （ボスはダメージ8倍）で、短い時間で倒す。共通の部分は _abyss.mjs。
import { diveTo, setupAdventurer, wait } from "./_abyss.mjs";

export { captionTop, endNote, path, patches, platform, slug, title, viewport } from "./_abyss.mjs";
import { css as baseCss } from "./_abyss.mjs";
// 拠点の武器のカードと強化の結果を大きく見せる
export const css = `${baseCss}
  .abyss .enhres { font-size: 20px; }
`;
export const catchCopy = "伝説の武器を、+10 まで鍛える";
export const hook = "伝説、出た。";
export const takes = 2;
// 手に入れて鍛える、明るめの pop
export const bgm = { style: "pop", seed: "abyss-weapons" };

export async function prepare(page) {
  await setupAdventurer(page, { weapon: { floor: 40, rar: 3 } });
  await diveTo(page, 44);
  await page.evaluate(() => {
    const A = window.__abyss,
      B = window.__bot;
    const s = B.openSpot([A.portal, A.stairs]);
    B.moveTo(s.x, s.y);
    B.clearFoes(600);
    B.tidy({ r: 120 });
  });
  await wait(page, 2.2);
  await page.evaluate(() => window.__bot.spawn(1, 46, { elite: true }));
  await wait(page, 0.3);
}

export async function play(page, { mark, caption, cut }) {
  const ev = (fn, arg) => page.evaluate(fn, arg);
  const fails = [];
  const check = (ok, what) => ok || fails.push(what);

  // 1. エリートを倒すと、伝説の武器が出る
  caption("強い敵を倒すと…", 2);
  await ev(() => {
    const A = window.__abyss;
    const e = A.foes.find((f) => !f.dead && f.elite);
    window.__elite = e;
  });
  await ev(() => window.__bot.fight(3000));
  const dropped = await ev(() => {
    const A = window.__abyss,
      e = window.__elite || A.P;
    const w = A.makeWeapon(A.floor, 4);
    A.dropWeapon(e.x, e.y, w);
    window.__legend = w;
    return true;
  });
  check(dropped, "伝説の武器を落とせない");
  mark("big");
  caption("伝説の武器、出た！", 2.4);
  await wait(page, 1.4);
  check(await ev(() => window.__bot.go(window.__elite.x, window.__elite.y, { near: 5, timeout: 2500 })), "伝説の武器を拾えない");
  await wait(page, 1.6);

  // 2. 拠点で +10 まで強化する
  await cut(async () => {
    await ev(() => {
      const A = window.__abyss,
        w = window.__legend;
      A.save.debug = false;
      A.goHome();
      A.save.store = A.save.store.filter((x) => x.id !== w.id);
      A.save.store.push(A.save.equip);
      A.save.equip = w;
      A.save.bank = 120000;
      A.persist();
    });
    await page.locator('#panel button[data-a="base"]').click();
    await page.locator("#btab-weapon").click();
    await wait(page, 0.4);
  });
  caption("拠点で鍛えて、+10 へ", 4.6);
  for (let lv = 1; lv <= 10; lv++) {
    const button = page.locator(`#panel button[data-a="enh"][data-id="${await ev(() => window.__legend.id)}"]`);
    if (!(await button.isEnabled().catch(() => false))) {
      fails.push(`+${lv} に強化できない`);
      break;
    }
    await button.click();
    mark(lv === 5 || lv === 10 ? "big" : "small");
    await wait(page, lv === 5 ? 0.7 : 0.38);
  }
  await wait(page, 1.2);
  check(await ev(() => (window.__abyss.save.equip.lv || 0) === 10), "+10 にならない");

  // 3. 鍛えた武器で、深淵の眼に挑む
  await cut(async () => {
    await ev(() => {
      const A = window.__abyss;
      A.save.debug = true;
      A.save.cheats.god = true;
      A.save.cheats.oneshot = true;
    });
    await diveTo(page, 50);
    await ev(() => {
      const A = window.__abyss,
        B = window.__bot;
      B.moveTo(17 * A.T + 8, A.boss.y);
    });
    await wait(page, 1.6);
  });
  caption("鍛えた武器で、ボスに挑む", 2.6);
  await ev(() => window.__bot.go(23 * window.__abyss.T, window.__abyss.boss.y, { near: 10, timeout: 3000 }));
  await ev(() => window.__bot.fight(6000, { radius: 400, until: () => window.__abyss.boss.dead }));
  if (!check(await ev(() => window.__abyss.boss.dead), "ボスを倒せない")) {
    // 時間内に倒せなかったときは、残りを少なくして、次の1撃で倒す
    await ev(() => (window.__abyss.boss.hp = 1));
    await ev(() => window.__bot.fight(2000, { radius: 400, until: () => window.__abyss.boss.dead }));
  }
  mark("big");
  caption("撃破！", 1.6);
  await wait(page, 1.6);
  // 50階のボスのあとに出る「深淵はまだ続いている（この先は準備中）」の帯は写さない
  await ev(() => (document.querySelector("#banner").style.visibility = "hidden"));
  await wait(page, 0.2);
  caption("最強の一本を、探しに行こう", 2.4);
  await wait(page, 2.4);
  return { score: -fails.length, note: fails.length ? fails.join("・") : "すべてうまくいった" };
}
