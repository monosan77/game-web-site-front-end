import { GA_MEASUREMENT_ID, SITE_URL } from "@/constants/site";

// アクセス解析（Google アナリティクス 4）。
// 手元の開発・CI の E2E・プレビューのアクセスでデータが汚れないよう、本番のドメインで開いたときだけ計測する。
// 計測する情報を増やしたら、プライバシーポリシー（app/(legal)/privacy）も確かめる

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const PRODUCTION_HOSTNAME = new URL(SITE_URL).hostname;

// 運営者が自分のブラウザを計測から外すための設定。どのページでも ?ga=off を付けて開くと外れ、?ga=on で戻る
const OPT_OUT_PARAM = "ga";
const OPT_OUT_STORAGE_KEY = "playhub:analytics-off";

export type OptOutChange = "off" | "on";

// ページを開いたときの URL で決まる（開いたあとの画面の切り替えでは変わらない）ため、1回だけ調べて覚えておく
let optOut: { excluded: boolean; change: OptOutChange | null } | undefined;

function readOptOut(): { excluded: boolean; change: OptOutChange | null } {
  if (optOut) return optOut;
  const param = new URLSearchParams(window.location.search).get(OPT_OUT_PARAM);
  const change = param === "off" || param === "on" ? param : null;
  let excluded = change === "off";
  try {
    if (change === "off") window.localStorage.setItem(OPT_OUT_STORAGE_KEY, "1");
    if (change === "on") window.localStorage.removeItem(OPT_OUT_STORAGE_KEY);
    excluded = window.localStorage.getItem(OPT_OUT_STORAGE_KEY) !== null;
  } catch {
    // 保存できないブラウザでは、?ga=off を付けて開いた回だけ外れる
  }
  optOut = { excluded, change };
  return optOut;
}

// ?ga=off / ?ga=on を付けて開いたときに、どちらにしたか（画面で知らせるため）。付いていなければ null
export function getOptOutChange(): OptOutChange | null {
  return readOptOut().change;
}

export function isAnalyticsEnabled(): boolean {
  return typeof window !== "undefined" && window.location.hostname === PRODUCTION_HOSTNAME && !readOptOut().excluded;
}

// GA4 の準備（Google の標準の設置コードと同じ）。命令は dataLayer に順番に積まれ、gtag.js を読み込んだときにまとめて処理される。
// イベントより先に必ず config を積むため、ページを開いた直後のイベントも取りこぼさない。何度呼んでも1回だけ行う
function ensureGtag(): (...args: unknown[]) => void {
  if (!window.gtag) {
    window.dataLayer = window.dataLayer ?? [];
    window.gtag = function gtag() {
      // gtag.js は arguments オブジェクトのまま積まれることを前提にしている
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    };
    window.gtag("js", new Date());
    window.gtag("config", GA_MEASUREMENT_ID);
  }
  return window.gtag;
}

// gtag.js を読み込む前に呼ぶ（components/providers/Analytics.tsx）
export function initAnalytics(): void {
  if (isAnalyticsEnabled()) {
    ensureGtag();
  }
}

// 送るイベントと、その中身（GA4 の推奨イベントがあるものは、その名前と項目名に合わせる）
type AnalyticsEvents = {
  // ゲーム・ツールを開いた
  play_content: { content_slug: string; content_type: "GAME" | "TOOL" };
  // ゲームが終わった
  game_over: { content_slug: string; score: number; logged_in: boolean };
  // 深淵の墓標: 潜り始めた（run_number はそのブラウザで何回目か）／終わった（生還・力尽きた・途中でやめた）
  abyss_dive: { start_floor: number; run_number: number };
  abyss_run_end: { result: "return" | "death" | "abandon"; floor: number };
  // ログインせずに名前を入れてランキングに登録した
  guest_score_submit: { content_slug: string; score: number };
  // リザルトの共有ボタンを使った（native: 端末の共有の画面で共有した / x: X の投稿画面を開いた / copy: コピーした）
  share_result: { content_slug: string; method: "native" | "x" | "copy" };
  // リザルトの「次に遊ぶゲーム」を押した（content_slug は遊び終わったゲーム）
  select_next_game: { content_slug: string; next_slug: string };
  // 一覧でキーワード検索した（推奨イベント）
  search: { search_term: string };
  // メールアドレスで登録・ログインした（推奨イベント）
  sign_up: { method: "email" };
  login: { method: "email" };
  // お気に入りに追加した
  add_favorite: { content_id: string };
  // 表示速度（Core Web Vitals）。名前は LCP・CLS・INP・FCP・TTFB
  web_vitals: { metric_name: string; value: number; metric_id: string; metric_rating: string };
};

export function trackEvent<Name extends keyof AnalyticsEvents>(name: Name, params: AnalyticsEvents[Name]): void {
  if (!isAnalyticsEnabled()) {
    return;
  }
  ensureGtag()("event", name, params);
}
