// 絵の細かさ。0 がいちばんきれいで、数が増えるほど軽い（1: 細かさ1.5倍まで / 2: 1倍 / 3: 影もなし）。
// 重い端末では自動で下げ、次に開いたときも同じ軽さで始める。
// "high" を入れておくと下げない（サムネイル・紹介動画の撮影用）
const KEY = "outpost-defense:quality";
export type Quality = 0 | 1 | 2 | 3;

const read = () => {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export function readQuality(): Quality {
  const value = Number(read());
  return value === 1 || value === 2 || value === 3 ? value : 0;
}

export function dropQuality(now: Quality): Quality {
  if (now === 3 || read() === "high") return now;
  const next = (now + 1) as Quality;
  try {
    window.localStorage.setItem(KEY, String(next));
  } catch {
    // 保存できなくても、この場では軽くする
  }
  return next;
}
