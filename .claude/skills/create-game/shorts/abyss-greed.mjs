// 深淵の墓標の紹介動画 3本目「あと1階の欲張り」: 金と武器をたくさん持って帰還の輪の前に立つが、帰らずに階段を降りる。
// 次の階でエリートに追われ、ハート1つで帰還の輪に駆け込んでギリギリ生還する。「帰るか、進むか」の緊張を見せる
// （doc-repo の 07-sns/videos/README.md「深淵の墓標のシリーズ」）。
//
// 体力が減っていくのを見せるため、この回だけ上の状態の表示（ハート・所持金）を出し、字幕はその下に出す。
// 倒れないよう、ハートが1つになったら無敵の時間を延ばし続ける（見た目は変わらない）。共通の部分は _abyss.mjs。
import { diveTo, setupAdventurer, wait } from "./_abyss.mjs";

export { endNote, path, patches, platform, slug, title, viewport } from "./_abyss.mjs";
import { css as baseCss } from "./_abyss.mjs";
// 状態の表示は上の帯の下に出す（タイトルの行と確認用モードの印は出さない）。字幕・カード・画面はその下
export const css = `${baseCss}
  .abyss header { visibility: visible; height: auto; margin-top: 96px; padding: 8px 14px; border-bottom: 2px solid var(--edge); }
  .abyss header h1, .abyss #dbgTag { display: none !important; }
  .abyss #hud { font-size: 17px; }
  .abyss .ov.on { padding-top: 112px; }
`;
export const captionTop = 132;
export const catchCopy = "欲張るほど、失うものも大きい";
export const hook = "帰る？ あと1階？";
export const takes = 2;
// 追われて逃げる回なので、ノリのある drive
export const bgm = { style: "drive", seed: "abyss-greed" };

const FLOOR = 36;

export async function prepare(page) {
  await setupAdventurer(page, { weapon: { floor: 34, rar: 3 } });
  await diveTo(page, FLOOR);
  await page.evaluate(() => {
    const A = window.__abyss,
      B = window.__bot;
    A.save.cheats.speed = false;
    A.P.gold = 2480;
    for (let i = 0; i < 6; i++) A.P.bag.push(A.makeWeapon(36, [1, 2, 2, 3, 1, 4][i]));
    A.P.hp = 3;
    B.moveTo(A.portal.x - 30, A.portal.y + 4);
    B.clearFoes(600);
    B.tidy();
  });
  await wait(page, 2.4);
}

export async function play(page, { mark, caption, cut }) {
  const ev = (fn, arg) => page.evaluate(fn, arg);
  const fails = [];
  const check = (ok, what) => ok || fails.push(what);

  // 1. 帰還の輪の前で迷い、帰らない
  caption("金2480・武器6本。ここで帰る？", 2.8);
  check(await ev(() => window.__bot.go(window.__abyss.portal.x, window.__abyss.portal.y, { near: 10 })), "帰還の輪に着かない");
  await ev(() => window.__bot.press("e"));
  await wait(page, 1.6);
  await ev(() => window.__bot.press("Escape"));
  mark("small");
  caption("…あと1階だけ", 2.2);
  await wait(page, 0.9);

  // 2. 階段を降りる
  await cut(async () => {
    await ev(() => {
      const A = window.__abyss,
        B = window.__bot;
      B.moveTo(A.stairs.x - 30, A.stairs.y + 4);
      B.clearFoes(600);
      B.tidy();
    });
    await wait(page, 0.6);
  });
  check(await ev(() => window.__bot.go(window.__abyss.stairs.x, window.__abyss.stairs.y, { near: 10 })), "階段に着かない");
  await ev(() => window.__bot.press("e"));
  await wait(page, 0.5);
  await ev(() => window.__bot.press("e"));
  await wait(page, 0.3);
  check(await ev(() => window.__abyss.floor === 37), "階段を降りられない");
  mark("small");
  await wait(page, 1.4);

  // 3. エリートに追われ、ハート1つで帰還の輪に駆け込む
  await cut(async () => {
    await ev(() => {
      const A = window.__abyss,
        B = window.__bot;
      // 帰還の輪から、歩いて6〜11マスの所で、エリートに囲まれている
      const ring = A.portal;
      let best = null;
      for (let a = 0; a < 16 && !best; a++) {
        const ang = (a / 16) * 6.28;
        const p = B.snap(ring.x + Math.cos(ang) * 120, ring.y + Math.sin(ang) * 120);
        A.P.x = p.x;
        A.P.y = p.y;
        const r = B.route(ring.x, ring.y);
        if (r.length >= 6 && r.length <= 11) best = p;
      }
      if (best) B.moveTo(best.x, best.y);
      B.clearFoes(600);
      B.tidy();
      A.save.cheats.god = false;
      A.save.cheats.oneshot = false;
      A.P.hp = 3;
      window.__keepAlive = setInterval(() => {
        if (A.P.hp <= 1) A.P.inv = Math.max(A.P.inv, 0.4);
      }, 30);
    });
    await wait(page, 1.6);
    await ev(() => window.__bot.spawn(4, 40, { elite: true }));
  });
  caption("強い敵に囲まれた…", 2.4);
  await ev(() => window.__bot.fight(2600, { until: () => window.__abyss.P.hp <= 1 }));
  caption("帰還の輪まで、走れ！", 2.4);
  // 回避（Shift）を使いながら帰還の輪へ
  const run = ev(() => window.__bot.go(window.__abyss.portal.x, window.__abyss.portal.y, { near: 10, timeout: 5000 }));
  for (let i = 0; i < 3; i++) {
    await wait(page, 0.5);
    await ev(() => window.__bot.press("Shift"));
  }
  check(await run, "帰還の輪に逃げ込めない");
  await ev(() => window.__bot.press("e"));
  await wait(page, 0.4);
  await ev(() => window.__bot.press("e"));
  await wait(page, 0.2);
  check(await ev(() => window.__abyss.mode === "home"), "生還できない");
  await ev(() => clearInterval(window.__keepAlive));
  mark("big");
  caption("ギリギリ、生還！", 1.8);
  await wait(page, 1.8);
  caption("あなたなら、どこで帰る？", 2.4);
  await wait(page, 2.4);
  return { score: -fails.length, note: fails.length ? fails.join("・") : "すべてうまくいった" };
}
