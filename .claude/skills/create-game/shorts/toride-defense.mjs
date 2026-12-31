// とりで防衛隊の紹介動画: ボスの面の後半から始め、砦を進化させながら守りきる
// 途中の対戦の保存データを入れて始める（ゲームのコードは書き換えない）
export const slug = "toride-defense";
export const title = "とりで防衛隊";
export const catchCopy = "砦を育てて城を守れ！";
export const hook = "この大群、<br>守りきれる？";
export const takes = 2;
export const playSeconds = 14;
export const bgm = { style: "drive" };

const tower = (x, y, kind, level, branch = null) => ({ x, y, kind, level, branch, spent: 100, aim: "first" });

// 最後の波の前（wave: 9）。砦はほどよく育っていて、進化させるお金がある
export const BATTLE = {
  stageId: "1-5",
  difficulty: "normal",
  wave: 9,
  gold: 860,
  lives: 18,
  towers: [
    tower(3, 2, "archer", 3, "a"),
    tower(2, 2, "ice", 3, "a"),
    tower(5, 3, "cannon", 3, "a"),
    tower(3, 3, "magic", 3),
    tower(5, 5, "magic", 3),
    tower(6, 5, "archer", 3, "b"),
    tower(3, 5, "cannon", 3),
    tower(2, 5, "ice", 2),
    tower(6, 6, "magic", 2),
    tower(3, 8, "archer", 3, "a"),
    tower(5, 8, "cannon", 2),
  ],
};
const PROGRESS = { stars: { "1-1": { normal: 3 }, "1-2": { normal: 3 }, "1-3": { normal: 3 }, "1-4": { normal: 2 } }, upgrades: {} };

export const click = async (page, x, y) => {
  const box = await page.getByTestId("toride-board").boundingBox();
  const wide = box.width > box.height;
  const [across, down] = wide ? [(y + 0.5) / 11, (x + 0.5) / 9] : [(x + 0.5) / 9, (y + 0.5) / 11];
  await page.mouse.click(box.x + across * box.width, box.y + down * box.height);
};

// 途中の対戦を始める
export async function resume(page, battle = BATTLE) {
  await page.evaluate(
    ([progress, saved]) => {
      localStorage.setItem("toride-defense:progress", JSON.stringify(progress));
      localStorage.setItem("toride-defense:battle", JSON.stringify(saved));
    },
    [PROGRESS, battle],
  );
  await page.reload();
  await page.getByTestId("toride-resume").click();
  await page.getByTestId("toride-board").waitFor();
}

export const evolve = async (page, x, y, choice) => {
  await click(page, x, y);
  const button = page.getByTestId("toride-upgrade").nth(choice);
  await page.waitForTimeout(450);
  const ready = (await button.count()) > 0 && (await button.isEnabled());
  if (ready) await button.click();
  await page.waitForTimeout(450);
  await click(page, x, y);
  return ready;
};

export const result = (page) => page.getByTestId("toride-battle").getAttribute("data-result");
export const nextWave = async (page) => {
  const button = page.getByTestId("toride-next");
  if (!(await button.isEnabled())) return false;
  await button.click();
  return true;
};

export async function prepare(page) {
  await resume(page);
  await nextWave(page);
  // 3倍速にして、ボスが見えるところまで進める
  for (let i = 0; i < 2; i++) await page.getByTestId("toride-speed").click();
  await page.waitForTimeout(700);
}

// ボスと戦いながら砦を進化させる
export async function play(page, { until, mark }) {
  const plan = [
    [5, 5, 0],
    [3, 5, 0],
    [3, 3, 1],
    [6, 6, 0],
    [2, 5, 0],
  ];
  let evolved = 0;
  let won = false;
  let next = Date.now() + 800;
  while (Date.now() < until) {
    if ((await result(page)) === "won") {
      if (!won) mark("big");
      won = true;
    } else if (plan.length > 0 && Date.now() > next && until - Date.now() > 4000) {
      const [x, y, choice] = plan[0];
      if (await evolve(page, x, y, choice)) {
        evolved += 1;
        mark(evolved === 1 ? "big" : "small");
        plan.shift();
      }
      next = Date.now() + 1700;
    }
    await page.waitForTimeout(120);
  }
  const lost = (await result(page)) === "lost";
  return { score: lost ? -1 : evolved + (won ? 10 : 0), note: `進化 ${evolved}回・${won ? "勝ち" : "途中"}` };
}
