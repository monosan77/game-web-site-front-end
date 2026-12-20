// 深淵の墓標の紹介動画 1本目「入口」: 潜る → 戦う → 拾う → 帰れば持ち帰れる → 欲張って倒れる → 墓標が残り、ほかの冒険者が見つける。
// 初めて見る人に、ゲームの決まりを1本で伝える（doc-repo の 07-sns/videos/README.md「深淵の墓標のシリーズ」）。
//
// PC 向けのゲームなので、広い画面（540×960）で撮り、ドット絵が大きく見えるように拡大率を上げる。
// 場面ごとに cut で暗転して、次の場面（階・場所・敵）を用意する。用意には、撮影のときだけ当てるコード（patches）で
// エンジンの中身を window.__abyss に出して使う。自動操作（歩く・戦う）は、ページの中で矢印キーとスペースを押して行う。
// 最後の場面は、別の冒険者（ブラウザの記録を消して開き直す）として、倒れた冒険者の墓標を見つけて調べる。
// 手元の back-end（墓標の API）が動いている必要がある。撮ったあと、手元の DB に試しの墓標が残る。
export const slug = "abyss";
export const title = "深淵の墓標";
export const catchCopy = "倒れた跡が、誰かの道しるべになる";
export const hook = "死んだら、墓標が残る。";
export const path = "/abyss/play";
export const viewport = { width: 540, height: 960 };
export const platform = "PCのブラウザで";
export const endNote = "無料・登録なし・PCのブラウザですぐ遊べる";
// 字幕は上の帯のすぐ下に出す（360×640 で組んだときの位置）
export const captionTop = 76;
export const takes = 1;
// 暗めのダンジョンなので、しっとりした dusk。種は動画ごとに変え、シリーズで同じ曲にならないようにする
export const bgm = { style: "dusk", seed: "abyss-intro" };

const ENGINE = "src/app/abyss/_game/engine.ts";
export const patches = [
  // エンジンの中身を外から読めるようにする
  {
    file: ENGINE,
    find: "  const ro = new ResizeObserver(resize);",
    replace: `  window.__abyss = {
    P, T, MW, MH, AREAS, solid, nearSpot, dive, die, attack, interact, persist, makeWeapon, mkFoe, makeElite,
    get foes() { return foes; }, get map() { return map; }, get portal() { return portal; }, get stairs() { return stairs; }, get chests() { return chests; },
    get tombs() { return tombs; }, get items() { return items; }, get mode() { return mode; }, get floor() { return floor; },
    get area() { return area; }, get save() { return save; },
  };
  const ro = new ResizeObserver(resize);`,
  },
  // 縦長の画面でも、ドット絵を大きく見せる（ふだんは幅 720 未満で 2 倍）
  { file: ENGINE, find: "S = r.width < 720 ? 2 :", replace: "S = r.width < 720 ? 3 :" },
];

// 上の帯（360×640 で 64。この画面では 96）の分だけ、上を空ける（上の状態の表示は、字幕とかぶるので見せない）。
// 操作の説明と出来事の欄は出さない。墓標を調べたときのカードは、ふだんは右下に出るが、下の帯（ショートでは YouTube の
// ボタン）に隠れるので、上のほうの真ん中に大きく出す。「E 調べる」の案内と、倒れた・生還したときの画面も、下の3割より上に出す
export const css = `
  .abyss header { visibility: hidden; height: 96px; padding: 0; border: 0; overflow: hidden; }
  .abyss footer, .abyss #log { display: none !important; }
  .abyss #card { left: 50% !important; right: auto !important; bottom: auto !important; top: 74px !important;
    transform: translateX(-50%) scale(1.45); transform-origin: top center; }
  .abyss #prompt { bottom: auto !important; top: 62% !important; }
  .abyss .ov.on { place-items: start center; padding-top: 74px; }
`;

// ページの中で動く自動操作（window.__bot）
function installBot() {
  const A = window.__abyss;
  const held = new Set();
  const key = (k, down) => {
    if (down === held.has(k)) return;
    if (down) held.add(k);
    else held.delete(k);
    window.dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { key: k, bubbles: true }));
  };
  const steer = (dx, dy) => {
    const l = Math.hypot(dx, dy) || 1;
    key("ArrowRight", dx / l > 0.38);
    key("ArrowLeft", dx / l < -0.38);
    key("ArrowDown", dy / l > 0.38);
    key("ArrowUp", dy / l < -0.38);
  };
  const stop = () => steer(0, 0);
  const free = (i, j) => i >= 0 && j >= 0 && i < A.MW && j < A.MH && A.map[j][i] === 0;
  // 床のマスをたどる道（8方向。角はすり抜けない）。目的のマスが壁なら、その手前まで
  function route(tx, ty) {
    const si = Math.floor(A.P.x / A.T),
      sj = Math.floor(A.P.y / A.T),
      gi = Math.floor(tx / A.T),
      gj = Math.floor(ty / A.T);
    const prev = new Map([[sj * A.MW + si, -1]]);
    const q = [[si, sj]];
    let end = null,
      bestD = 1e9;
    while (q.length) {
      const [i, j] = q.shift();
      const d = Math.abs(i - gi) + Math.abs(j - gj);
      if (d < bestD) {
        bestD = d;
        end = [i, j];
      }
      if (d === 0) break;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const ni = i + di,
          nj = j + dj;
        if (!free(ni, nj) || prev.has(nj * A.MW + ni)) continue;
        if (di && dj && (!free(i + di, j) || !free(i, j + dj))) continue;
        prev.set(nj * A.MW + ni, j * A.MW + i);
        q.push([ni, nj]);
      }
    }
    const path = [];
    for (let c = end[1] * A.MW + end[0]; c !== -1; c = prev.get(c)) path.unshift(c);
    return path.slice(1).map((c) => ({ x: (c % A.MW) * A.T + 8, y: Math.floor(c / A.MW) * A.T + 8 }));
  }
  // (x, y) の近く（near 以内）まで歩く
  function go(x, y, { near = 10, timeout = 5000 } = {}) {
    return new Promise((resolve) => {
      const t0 = performance.now();
      let path = [],
        at = 0;
      const id = setInterval(() => {
        const d = Math.hypot(x - A.P.x, y - A.P.y);
        if (d < near || performance.now() - t0 > timeout || A.mode !== "play") {
          clearInterval(id);
          stop();
          return resolve(d < near);
        }
        if (performance.now() - at > 250) {
          path = route(x, y);
          at = performance.now();
        }
        while (path.length && Math.hypot(path[0].x - A.P.x, path[0].y - A.P.y) < 5) path.shift();
        const p = path.length > 1 || d > 18 ? path[0] || { x, y } : { x, y };
        steer(p.x - A.P.x, p.y - A.P.y);
      }, 30);
    });
  }
  // 近くの敵を倒し続ける（ms たつか、敵がいなくなるまで。until を渡したときは until が真になるまで）
  // noLoot: 敵が落とした武器を消す（拾うと武器のカードが出て、画面の上をふさぐため）
  function fight(ms, { radius = 110, until, noLoot = false } = {}) {
    return new Promise((resolve) => {
      const t0 = performance.now();
      let path = [],
        at = 0;
      const id = setInterval(() => {
        if (noLoot) A.items.length = 0;
        const foes = A.foes.filter((f) => !f.dead && Math.hypot(f.x - A.P.x, f.y - A.P.y) < radius);
        if (performance.now() - t0 > ms || A.mode !== "play" || (until && until()) || (!foes.length && !until)) {
          clearInterval(id);
          stop();
          return resolve();
        }
        if (!foes.length) return stop();
        foes.sort((a, b) => Math.hypot(a.x - A.P.x, a.y - A.P.y) - Math.hypot(b.x - A.P.x, b.y - A.P.y));
        const f = foes[0],
          d = Math.hypot(f.x - A.P.x, f.y - A.P.y);
        if (d > 20) {
          if (performance.now() - at > 200) {
            path = route(f.x, f.y);
            at = performance.now();
          }
          while (path.length && Math.hypot(path[0].x - A.P.x, path[0].y - A.P.y) < 5) path.shift();
          const p = path.length > 1 ? path[0] : f;
          steer(p.x - A.P.x, p.y - A.P.y);
        } else stop();
        if (d < 26) A.attack(f.x - A.P.x, f.y - A.P.y);
      }, 30);
    });
  }
  const press = (k) => {
    key(k, true);
    key(k, false);
  };
  // 広い床の真ん中（周りの 7×7 マスに床が多い所）。avoid の近くは選ばない
  function openSpot(avoid = []) {
    let best = null,
      bs = -1;
    for (let j = 3; j < A.MH - 3; j++)
      for (let i = 3; i < A.MW - 3; i++) {
        if (!free(i, j)) continue;
        const x = i * A.T + 8,
          y = j * A.T + 8;
        if (avoid.some((o) => o && Math.hypot(o.x - x, o.y - y) < 90)) continue;
        let s = 0;
        for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) s += free(i + a, j + b) ? 1 : 0;
        if (s > bs) {
          bs = s;
          best = { x, y };
        }
      }
    return best;
  }
  // (x, y) にいちばん近い床のマスの真ん中へ移す（マスの端に置くと、壁に引っかかって動けないことがある）
  function moveTo(x, y) {
    let best = null,
      bd = 1e9;
    for (let j = 0; j < A.MH; j++)
      for (let i = 0; i < A.MW; i++) {
        // 周りの4マスも床の所だけ（通路の行き止まりや、壁のすぐ横を避ける）
        if (!free(i, j) || !free(i + 1, j) || !free(i - 1, j) || !free(i, j + 1) || !free(i, j - 1)) continue;
        const cx = i * A.T + 8,
          cy = j * A.T + 8,
          d = Math.hypot(cx - x, cy - y);
        if (d < bd) {
          bd = d;
          best = { x: cx, y: cy };
        }
      }
    A.P.x = best.x;
    A.P.y = best.y;
    A.P.vx = A.P.vy = 0;
  }
  // まわりに敵を出す（気づいた状態で）
  function spawn(n, r = 44, { elite = false, types } = {}) {
    const pool = types || A.AREAS[A.area].pool;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + 0.3,
        p = A.nearSpot(A.P.x + Math.cos(a) * r, A.P.y + Math.sin(a) * r, 8),
        f = A.mkFoe(pool[i % pool.length], p.x, p.y, A.floor);
      if (elite) A.makeElite(f, A.floor);
      f.aware = true;
      A.foes.push(f);
    }
  }
  function clearFoes(r = 160) {
    for (const f of A.foes) if (Math.hypot(f.x - A.P.x, f.y - A.P.y) < r) f.dead = true;
  }
  // 場面を変えるときの片づけ: 前の場面のカードを消し、近くの墓標（keep 以外）を画面から外す。
  // 試し撮りのたびに同じ場所で倒れるので、前に撮ったときの墓標が固まっていて、E で別の墓標を調べてしまうため
  function tidy({ keep, r = 70 } = {}) {
    document.querySelector("#card").style.display = "none";
    for (let i = A.tombs.length - 1; i >= 0; i--) {
      const t = A.tombs[i];
      if (t !== keep && Math.hypot(t.x - (keep || A.P).x, t.y - (keep || A.P).y) < r) A.tombs.splice(i, 1);
    }
  }
  window.__bot = { go, fight, press, stop, openSpot, moveTo, spawn, clearFoes, tidy, route };
}

const wait = (page, sec) => page.waitForTimeout(sec * 1000);

// 冒険者を用意する（確認用モードで無敵。移動は速くしない）
async function setupAdventurer(page, { name, weapon }) {
  await page.getByRole("button", { name: /はじめる/ }).click();
  await page.waitForFunction(() => window.__abyss && window.__abyss.mode === "base");
  await page.evaluate(
    ({ name, weapon }) => {
      const A = window.__abyss;
      A.save.debug = true;
      A.save.cheats = { god: true, oneshot: true, speed: false, fullmap: false, keys: false, info: false, slow: false };
      if (name) A.save.name = name;
      if (weapon) A.save.equip = A.makeWeapon(weapon.floor, weapon.rar);
      A.persist();
    },
    { name, weapon },
  );
  await page.evaluate(installBot);
}

async function diveTo(page, floor) {
  await page.evaluate((n) => window.__abyss.dive(n), floor);
  await page.waitForFunction(() => window.__abyss.mode === "play");
  await wait(page, 0.3);
}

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
