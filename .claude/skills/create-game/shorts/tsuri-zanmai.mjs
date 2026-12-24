// つりざんまいの紹介動画: うきが沈んだ瞬間に合わせ、糸の張りを見ながら巻いて、次々に釣り上げる
// 画面の data-phase（待つ・沈んだ・巻く・結果）と data-tension（糸の張り）を読んで、スペースキーを押したり離したりする
export const slug = "tsuri-zanmai";
export const title = "つりざんまい";
export const catchCopy = "大物を釣り上げろ！";
export const hook = "糸が切れる前に、<br>釣り上げろ！";
export const takes = 3;
export const playSeconds = 20;
// 海でのんびり、ときどき引き合いで盛り上がるので、明るい pop
export const bgm = { style: "pop" };

// スコアの行を消し、海を少し小さくして、「まく」ボタンと糸の張りのメーターまで下の帯の上に収める
export const css = `
  main .flex.items-stretch.gap-3 { display: none !important; }
  div:has(> [data-phase]) { max-width: 300px !important; margin-inline: auto; }
`;

const sea = (page) => page.locator("[data-phase]").first();
const phase = (page) => sea(page).getAttribute("data-phase");

async function waitPhase(page, list, until) {
  while (Date.now() < until) {
    const p = await phase(page);
    if (list.includes(p)) return p;
    await page.waitForTimeout(20);
  }
  return null;
}

// 1匹釣る。釣れたら魚の名前と大きさを返す
async function fishOnce(page, until, mark) {
  if (!(await waitPhase(page, ["wait"], until))) return null;
  if ((await waitPhase(page, ["bite", "over"], until)) !== "bite") return null;
  await page.waitForTimeout(140);
  await page.keyboard.down(" ");
  let holding = true;
  while (Date.now() < until && (await phase(page)) === "reel") {
    const t = Number(await sea(page).getAttribute("data-tension"));
    if (holding && t > 64) {
      await page.keyboard.up(" ");
      holding = false;
    } else if (!holding && t < 36) {
      await page.keyboard.down(" ");
      holding = true;
    }
    await page.waitForTimeout(15);
  }
  if (holding) await page.keyboard.up(" ");
  if ((await phase(page)) !== "result") return null;
  const text = (await page.getByText(/\d+cm/).first().textContent().catch(() => "")) ?? "";
  if (text) mark(text.includes("長ぐつ") ? "small" : "big");
  return text;
}

export async function prepare(page) {
  await page.getByRole("button", { name: "スタート", exact: true }).click();
  await page.waitForTimeout(400);
}

export async function play(page, { until, mark }) {
  const caught = [];
  while (Date.now() < until - 1500) {
    const text = await fishOnce(page, until - 300, mark);
    if (text) caught.push(text.replace(/\s+/g, ""));
  }
  await page.waitForTimeout(Math.max(0, until - Date.now()));
  const fish = caught.filter((t) => !t.includes("長ぐつ"));
  return { score: fish.length * 2 + caught.length, note: caught.join("・") || "釣れなかった" };
}
