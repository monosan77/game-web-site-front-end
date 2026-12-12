// 今週の深淵の期間。週は日本時間の月曜0時に切り替わる（doc-repo/06-games/abyss/README.md の「今週の深淵」）。
// ゲーム本体（_game/engine.ts）の WEEK0・weekNow・weekLabel と同じ計算。片方を変えたら、もう片方も合わせる

// 1970/1/5（月）0時（日本時間）。週の数え始め
const WEEK0_MS = Date.UTC(1970, 0, 4, 15);
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

// 日本時間の「月/日」
function jstMonthDay(ms: number): string {
  const d = new Date(ms + JST_OFFSET_MS);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
}

// 今週の深淵の期間（例: 「12/7〜12/13」）
export function weekLabel(now: number): string {
  const week = Math.floor((now - WEEK0_MS) / WEEK_MS);
  const start = WEEK0_MS + week * WEEK_MS;
  return `${jstMonthDay(start)}〜${jstMonthDay(start + WEEK_MS - DAY_MS)}`;
}

// 今の時刻での期間。入口のページ（サーバーで1時間ごとに作り直す）で使う
export function currentWeekLabel(): string {
  return weekLabel(Date.now());
}
