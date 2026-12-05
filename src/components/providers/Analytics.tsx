"use client";

import { useEffect, useSyncExternalStore } from "react";
import Script from "next/script";
import { useReportWebVitals } from "next/web-vitals";
import { GA_MEASUREMENT_ID } from "@/constants/site";
import { initAnalytics, isAnalyticsEnabled, trackEvent } from "@/lib/analytics";

// ドメインは変わらないため、変化の通知はしない
const subscribe = () => () => {};

// 表示速度を受け取る関数。画面を描き直すたびに作り直すと、何度も登録されて同じ値が重複して送られるため、外で1回だけ作る
function reportWebVitals(metric: Parameters<Parameters<typeof useReportWebVitals>[0]>[0]) {
  trackEvent("web_vitals", {
    metric_name: metric.name,
    // GA4 の値は整数で集計するため、CLS（小数）は 1000 倍する
    value: Math.round(metric.name === "CLS" ? metric.value * 1000 : metric.value),
    metric_id: metric.id,
    metric_rating: metric.rating,
  });
}

// Google アナリティクス 4 の読み込みと、表示速度（Core Web Vitals）の送信。本番のドメインで開いたときだけ動く（lib/analytics.ts）。
// ページビューは GA4 が自動で数える（画面の切り替えも「拡張計測機能」のブラウザ履歴の変化で数える）
export function Analytics() {
  // サーバーではドメインが分からないため、ブラウザで判定する（サーバーとの表示の食い違いを避けるため useSyncExternalStore を使う）
  const enabled = useSyncExternalStore(subscribe, isAnalyticsEnabled, () => false);

  useEffect(() => {
    initAnalytics();
  }, []);
  useReportWebVitals(reportWebVitals);

  return enabled ? (
    <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} strategy="afterInteractive" />
  ) : null;
}
