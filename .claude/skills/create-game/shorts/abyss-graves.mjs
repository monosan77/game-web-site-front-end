// 深淵の墓標の紹介動画 2本目「みんなの墓標」: ほかの冒険者の墓標が並ぶ階を歩き、一言と遺品を拾う。
// 先を越された墓標もあり、最後は拠点で「あなたの遺品を ○○ さんが拾っていった」と知らされる。
// ほかの人の死が自分の助けになり、自分の死も誰かの助けになる、このゲームにしかないところを見せる
// （doc-repo の 07-sns/videos/README.md「深淵の墓標のシリーズ」）。
//
// ほかの冒険者（ミナト・ソラ・ハル・リン）の墓標は、撮る前にゲームの API で手元のサーバーに本物として建てる。
// 共通の部分（撮り方・自動操作）は _abyss.mjs。
import { diveTo, setupAdventurer, wait } from "./_abyss.mjs";

export { captionTop, endNote, path, patches, platform, slug, title, viewport } from "./_abyss.mjs";
import { css as baseCss } from "./_abyss.mjs";
// 拠点で出る知らせ（あなたの遺品を…）を大きく見せる
export const css = `${baseCss}
  .abyss #panel p[style*="--ghost"] { font-size: 22px; line-height: 1.5; padding: 10px 12px; border: 2px solid var(--ghost);
    background: rgba(143, 211, 255, 0.08); }
`;
export const catchCopy = "ほかの冒険者の墓標が、深淵に残る";
export const hook = "誰かの墓標から、拾え。";
export const takes = 1;
// 1本目（dusk）と変える。人の跡をたどる、静かで少しあたたかい calm
export const bgm = { style: "calm", seed: "abyss-graves" };

const FLOOR = 14;

export async function prepare(page) {
  await setupAdventurer(page, { weapon: { floor: 12, rar: 2 } });
  // いったん潜って地図を作り、墓標を建てる場所を決める（地図は週と階で決まるので、潜り直しても同じ）
  await diveTo(page, FLOOR);
  const ok = await page.evaluate(async (F) => {
    const A = window.__abyss,
      B = window.__bot,
      net = A.net,
      week = A.runWeek;
    const s = B.openSpot([A.portal, A.stairs]);
    const at = (dx, dy) => B.snap(s.x + dx, s.y + dy);
    const adventurer = async (name) => {
      const pid = crypto.randomUUID();
      await net.setName(pid, name);
      return pid;
    };
    const grave = async (pid, floor, p, message, loot) =>
      (
        await net.create({ playerId: pid, week, floor, x: p.x, y: p.y, message, style: "stone", loot })
      ).id;
    const [minato, sora, haru, rin] = await Promise.all(["ミナト", "ソラ", "ハル", "リン"].map(adventurer));
    const pos = { sora: at(-40, -34), minato: at(30, 6), haru: at(84, -30) };
    await grave(sora, F, pos.sora, "この部屋　回復薬　あり", { gold: 150, weapons: [] });
    await grave(minato, F, pos.minato, "この先　強い敵　注意", { gold: 240, weapons: [A.makeWeapon(F, 3)] });
    const haruId = await grave(haru, F, pos.haru, "右の部屋　お宝　最高", { gold: 90, weapons: [] });
    // ハルの遺品は、リンが先に拾った
    await net.take(haruId, rin);
    // 自分の墓標（地下9階）を、ソラが拾った
    const msg = "ここ　骸骨　逃げろ";
    const mine = await grave(A.save.pid, 9, { x: 200, y: 200 }, msg, { gold: 120, weapons: [] });
    await net.take(mine, sora);
    A.save.graves = [{ sid: mine, floor: 9, week, x: 200, y: 200, gold: 120, weps: [], msg, style: "stone" }];
    A.persist();
    window.__spot = { s, pos };
    // 建てた墓標を受け取り直すため、受け取った墓標の控えを消して潜り直す
    A.graveCache.clear();
    return true;
  }, FLOOR);
  if (!ok) throw new Error("墓標を建てられなかった");
  await diveTo(page, FLOOR);
  await page.waitForFunction(() => window.__abyss.tombs.filter((t) => t.real).length >= 3, null, { timeout: 8000 });
  await page.evaluate(() => {
    const A = window.__abyss,
      B = window.__bot,
      { s } = window.__spot;
    const find = (name) => A.tombs.find((t) => t.real && t.name === name);
    window.__minato = find("ミナト");
    window.__haru = find("ハル");
    B.moveTo(s.x - 100, s.y + 4);
    B.clearFoes(600);
    // 調べる墓標のすぐ近くにある、昔の冒険者の墓標を外す（E で別の墓標を調べないように）
    B.tidy({ keep: window.__minato, r: 26 });
    B.tidy({ keep: window.__haru, r: 26 });
  });
  await wait(page, 2.4);
}

export async function play(page, { mark, caption, cut }) {
  const ev = (fn, arg) => page.evaluate(fn, arg);
  const fails = [];
  const check = (ok, what) => ok || fails.push(what);
  const cardHas = (text) => ev((t) => document.querySelector("#card").textContent.includes(t), text);

  // 1. 墓標の並ぶ部屋を歩く
  caption("倒れた冒険者の数だけ、墓標が建つ", 3);
  check(await ev(() => window.__bot.go(window.__minato.x - 12, window.__minato.y, { near: 6, timeout: 6000 })), "ミナトの墓標に着かない");
  await wait(page, 0.3);

  // 2. ミナトの墓標: 一言と遺品を拾う
  await ev(() => window.__bot.press("e"));
  await wait(page, 0.6);
  check(await cardHas("ミナト の墓標"), "ミナトの墓標のカードが出ない");
  mark("big");
  caption("一言と、遺品が残っている", 2.4);
  await wait(page, 2.4);
  caption("遺品は、早い者勝ち", 2.2);
  await wait(page, 1.2);

  // 3. ハルの墓標: 先を越されていた
  check(await ev(() => window.__bot.go(window.__haru.x - 12, window.__haru.y, { near: 6, timeout: 4000 })), "ハルの墓標に着かない");
  await wait(page, 0.2);
  await ev(() => window.__bot.press("e"));
  await wait(page, 0.5);
  check(await cardHas("リン"), "ハルの墓標のカードが出ない");
  mark("small");
  caption("先を越されることも", 2.4);
  await wait(page, 2.6);

  // 4. 拠点に戻ると、自分の遺品が拾われたと知らされる
  await cut(async () => {
    // 拠点に確認用モードの切り替えが出ないよう、切ってから戻る
    await ev(() => {
      window.__abyss.save.debug = false;
      window.__abyss.goHome();
    });
    await page.locator('#panel button[data-a="base"]').click();
    await page.waitForFunction(() => document.querySelector("#panel").textContent.includes("ソラ"), null, {
      timeout: 8000,
    });
  });
  check(await ev(() => document.querySelector("#panel").textContent.includes("ソラ")), "拠点の知らせが出ない");
  mark("toll");
  caption("あなたの遺品も、誰かが拾っていく", 3.4);
  await wait(page, 3.6);
  return { score: -fails.length, note: fails.length ? fails.join("・") : "すべてうまくいった" };
}
