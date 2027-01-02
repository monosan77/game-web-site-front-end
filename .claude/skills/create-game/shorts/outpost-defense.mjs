// 第七採掘基地の紹介動画: ボスの面の後半から始め、砲台を進化させながら守りきる
// 今の紹介動画は、カメラを動かせる film/ で作っている（references/preview.md「3D のゲームの動画」）。ここは、画面を撮るときの対戦の用意にも使う
// 途中の対戦の保存データを入れて始める（ゲームのコードは書き換えない）
export const slug = "outpost-defense";
export const title = "第七採掘基地";
export const catchCopy = "砲台を育てて基地を守れ";
export const hook = "この大群、<br>守りきれる？";
export const takes = 2;
export const playSeconds = 14;
export const bgm = { style: "drive" };

const tower = (x, y, kind, level, branch = null) => ({ x, y, kind, level, branch, spent: 100, aim: "first" });

// 最後の波の前（wave: 16）。砲台はほどよく育っていて、進化させる資材がある
export const BATTLE = {
  stageId: "1-5",
  difficulty: "normal",
  wave: 16,
  gold: 860,
  lives: 18,
  towers: [
    tower(3, 2, "gun", 3, "a"),
    tower(2, 2, "cooler", 3, "a"),
    tower(5, 3, "howitzer", 3, "a"),
    tower(3, 3, "coil", 3),
    tower(5, 5, "coil", 3),
    tower(6, 5, "gun", 3, "b"),
    tower(3, 5, "howitzer", 3),
    tower(2, 5, "cooler", 2),
    tower(6, 6, "coil", 2),
    tower(3, 8, "gun", 3, "a"),
    tower(5, 8, "howitzer", 2),
  ],
};
const PROGRESS = { stars: { "1-1": { normal: 3 }, "1-2": { normal: 3 }, "1-3": { normal: 3 }, "1-4": { normal: 2 } }, upgrades: {} };

// 盤は3Dなので、マスの画面の上の場所は、盤の data-cells（行は「;」、列は空白で区切った x,y）から読む
// スマホの大きさでは拡大して始まるので、先に「全体」を押して、どのマスも見えるようにする
export const click = async (page, x, y) => {
  const board = page.getByTestId("outpost-board");
  const zoom = page.getByTestId("outpost-zoom");
  if ((await zoom.count()) > 0 && (await zoom.getAttribute("aria-pressed")) === "false") {
    await zoom.click();
    await page.waitForTimeout(1200);
  }
  const box = await board.boundingBox();
  const rows = (await board.getAttribute("data-cells")).split(";");
  const [left, top] = rows[y].split(" ")[x].split(",").map(Number);
  await page.mouse.click(box.x + left, box.y + top);
};

// 途中の対戦を始める
export async function resume(page, battle = BATTLE) {
  await page.evaluate(
    ([progress, saved]) => {
      localStorage.setItem("outpost-defense:progress", JSON.stringify(progress));
      localStorage.setItem("outpost-defense:battle", JSON.stringify(saved));
      // 撮影では、自動で画質を下げない
      localStorage.setItem("outpost-defense:quality", "high");
    },
    [PROGRESS, battle],
  );
  await page.reload();
  await page.getByTestId("outpost-resume").click();
  await page.getByTestId("outpost-board").waitFor();
}

export const evolve = async (page, x, y, choice) => {
  await click(page, x, y);
  const button = page.getByTestId("outpost-upgrade").nth(choice);
  await page.waitForTimeout(450);
  const ready = (await button.count()) > 0 && (await button.isEnabled());
  if (ready) await button.click();
  await page.waitForTimeout(450);
  await click(page, x, y);
  return ready;
};

export const result = (page) => page.getByTestId("outpost-battle").getAttribute("data-result");
export const nextWave = async (page) => {
  const button = page.getByTestId("outpost-next");
  if (!(await button.isEnabled())) return false;
  await button.click();
  return true;
};

export async function prepare(page) {
  await resume(page);
  await nextWave(page);
  // 3倍速にして、ボスが見えるところまで進める
  for (let i = 0; i < 2; i++) await page.getByTestId("outpost-speed").click();
  await page.waitForTimeout(700);
}

// ボスと戦いながら砲台を進化させる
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
