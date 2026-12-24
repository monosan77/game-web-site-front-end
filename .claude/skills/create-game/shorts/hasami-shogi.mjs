// はさみ将棋の紹介動画: 相手の「と」を縦横にはさんで取り、5枚取って勝つ
// 盤の駒は各マスの data-piece から読む。自分の手は、取れる手があれば取り、なければ取られにくい手を選ぶ（ゲームのコードは書き換えない）
export const slug = "hasami-shogi";
export const title = "はさみ将棋";
export const catchCopy = "はさんで取れ！";
export const hook = "はさんで、<br>まとめて取れ！";
export const takes = 3;
export const playSeconds = 20;
// じっくり考える対戦なので、落ち着いた calm
export const bgm = { style: "calm" };

// 勝ったあとのゲームオーバーの画面が録画に映らないよう、撮影のときだけ結果を長く見せる
export const patches = [
  {
    file: "src/app/play/[slug]/_games/hasamiShogi/constants.ts",
    find: "export const RESULT_SHOW_MS = 1800;",
    replace: "export const RESULT_SHOW_MS = 60000;",
  },
];

// スコアの行と下の操作説明を消し、盤を少し小さくして、下の駒台まで下の帯の上に収める
export const css = `
  main .flex.items-stretch.gap-3 { display: none !important; }
  div[data-phase] { max-width: 304px !important; }
`;

const phase = (page) => page.locator("div[data-phase]").first().getAttribute("data-phase");
const taken = async (page, side) => Number((await page.getByTestId(`taken-${side}`).textContent()).split("/")[0]);

async function waitPhase(page, list, until) {
  while (Date.now() < until) {
    const p = await phase(page);
    if (list.includes(p)) return p;
    await page.waitForTimeout(30);
  }
  return null;
}

// 盤を読んで、あなた（1）の手を決める
function pickMove(page) {
  return page.evaluate(() => {
    const N = 9;
    const b = [...document.querySelectorAll("[data-cell]")].map((el) => Number(el.getAttribute("data-piece")));
    const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    const inb = (r, c) => r >= 0 && r < N && c >= 0 && c < N;
    const dests = (bd, i) => {
      const out = [];
      for (const [dr, dc] of dirs) {
        let r = Math.floor(i / N) + dr, c = (i % N) + dc;
        while (inb(r, c) && bd[r * N + c] === 0) { out.push(r * N + c); r += dr; c += dc; }
      }
      return out;
    };
    const caps = (bd, to, side) => {
      const en = side === 1 ? 2 : 1;
      let n = 0;
      for (const [dr, dc] of dirs) {
        let r = Math.floor(to / N) + dr, c = (to % N) + dc, k = 0;
        while (inb(r, c) && bd[r * N + c] === en) { k++; r += dr; c += dc; }
        if (k && inb(r, c) && bd[r * N + c] === side) n += k;
      }
      return n;
    };
    const after = (bd, f, t, side) => { const x = bd.slice(); x[t] = side; x[f] = 0; return x; };
    let best = null, bestScore = -1e9;
    for (let i = 0; i < 81; i++) {
      if (b[i] !== 1) continue;
      for (const t of dests(b, i)) {
        const x = after(b, i, t, 1);
        let s = caps(x, t, 1) * 100 + Math.random() * 3;
        let worst = 0;
        for (let j = 0; j < 81; j++) if (x[j] === 2) for (const tt of dests(x, j)) worst = Math.max(worst, caps(after(x, j, tt, 2), tt, 2));
        s -= worst * 60;
        if (s > bestScore) { bestScore = s; best = [i, t]; }
      }
    }
    return best;
  });
}

// 1手指す。pace: 駒を選んでから動かすまでの間（ms）
async function myMove(page, pace, until) {
  if ((await waitPhase(page, ["player", "won", "draw", "lost"], until)) !== "player") return false;
  const [from, to] = await pickMove(page);
  await page.waitForTimeout(pace * 0.6);
  await page.locator(`[data-cell="${from}"]`).click();
  await page.waitForTimeout(pace);
  await page.locator(`[data-cell="${to}"]`).click();
  return true;
}

// 録画の前に、入門の相手から3枚取るところまで進めておく（最初の数秒から取るところが映る。録画の間にあと2枚で勝つ）
export async function prepare(page) {
  await page.getByRole("button", { name: /入門/ }).click();
  await page.getByRole("button", { name: "スタート", exact: true }).click();
  const limit = Date.now() + 120000;
  while (Date.now() < limit && (await taken(page, 1)) < 3) {
    if (!(await myMove(page, 0, limit))) break;
  }
  await waitPhase(page, ["player"], Date.now() + 5000);
}

export async function play(page, { until, mark }) {
  let captures = 0;
  let won = false;
  while (Date.now() < until - 1000) {
    const before = await taken(page, 1);
    if (!(await myMove(page, 420, until - 1000))) break;
    // 取った駒が消えるのを待ってから、勝ったか調べる
    await page.waitForTimeout(600);
    if ((await taken(page, 1)) > before) {
      captures++;
      if ((await phase(page)) === "won") {
        won = true;
        mark("big");
        break;
      }
      mark("small");
    }
  }
  await page.waitForTimeout(Math.max(0, until - Date.now()));
  const p = await phase(page);
  return { score: (won ? 10 : 0) + captures - (p === "lost" ? 20 : 0), note: `${captures}枚取った${won ? "・勝った" : ""}` };
}
