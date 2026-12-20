// 深淵の墓標の紹介動画（shorts/abyss-*.mjs）で共通に使うもの。シナリオはここから読み込み、そのまま export し直す。
//
// PC 向けのゲームなので、広い画面（540×960）で撮り、ドット絵が大きく見えるように拡大率を上げる。
// 場面の用意には、撮影のときだけ当てるコード（patches）でエンジンの中身を window.__abyss に出して使う。
// 自動操作（歩く・戦う）は、ページの中で矢印キーとスペースを押して行う（window.__bot）。
// 手元の back-end（墓標の API）が動いている必要がある。撮ったあと、手元の DB に試しの墓標が残る。
export const slug = "abyss";
export const title = "深淵の墓標";
export const path = "/abyss/play";
export const viewport = { width: 540, height: 960 };
export const platform = "PCのブラウザで";
export const endNote = "無料・登録なし・PCのブラウザですぐ遊べる";
// 字幕は上の帯のすぐ下に出す（360×640 で組んだときの位置）
export const captionTop = 76;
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
    get area() { return area; }, get save() { return save; }, get runWeek() { return runWeek; },
    get boss() { return boss; }, net, graveCache, goHome, showBase, checkMyGraves, dropWeapon,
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
  .abyss #card { left: 50% !important; right: auto !important; bottom: auto !important; top: 96px !important;
    transform: translateX(-50%) scale(1.45); transform-origin: top center; }
  .abyss #prompt { bottom: auto !important; top: 62% !important; }
  .abyss .ov.on { place-items: start center; padding-top: 96px; }
`;

// ページの中で動く自動操作（window.__bot）
export function installBot() {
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
  // (x, y) にいちばん近い、周りも床のマスの真ん中
  function snap(x, y) {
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
    return best;
  }
  // (x, y) にいちばん近い床のマスの真ん中へ移す（マスの端に置くと、壁に引っかかって動けないことがある）
  function moveTo(x, y) {
    const p = snap(x, y);
    A.P.x = p.x;
    A.P.y = p.y;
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
  window.__bot = { go, fight, press, stop, openSpot, snap, moveTo, spawn, clearFoes, tidy, route };
}

export const wait = (page, sec) => page.waitForTimeout(sec * 1000);

// 冒険者を用意する（確認用モードで無敵。移動は速くしない）
export async function setupAdventurer(page, { name, weapon }) {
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

export async function diveTo(page, floor) {
  await page.evaluate((n) => window.__abyss.dive(n), floor);
  await page.waitForFunction(() => window.__abyss.mode === "play");
  await wait(page, 0.3);
}

