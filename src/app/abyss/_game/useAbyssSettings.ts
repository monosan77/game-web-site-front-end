import { useCallback, useEffect, useState } from "react";

// 深淵の墓標の設定（スタート画面で変える）。ゲームの進み具合（pikopla-abyss-v1）とは別に、このブラウザに覚えておく。
// 「データを消して最初から」でも消さない
export const ABYSS_SETTINGS_KEY = "pikopla-abyss-settings-v1";

// 常に出す地図の出し方（右上に小さく・中央に薄く・出さない）。M で開く大きな地図とは別
export type AbyssMapMode = "corner" | "center" | "off";

export type AbyssSettings = {
  // 効果音の音量（0〜100）
  volume: number;
  // BGM の音量（0〜100）
  bgm: number;
  // 画面の揺れ・光を抑える（スタート画面の背景の動きも止める）
  calm: boolean;
  mapMode: AbyssMapMode;
};

const DEFAULT_SETTINGS: AbyssSettings = { volume: 100, bgm: 60, calm: false, mapMode: "corner" };

// 保存がなければ、画面の揺れ・光を抑えるかは OS の動きを減らす設定に合わせる
function readSettings(): AbyssSettings {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  try {
    const raw = window.localStorage.getItem(ABYSS_SETTINGS_KEY);
    if (raw !== null) return { ...DEFAULT_SETTINGS, calm, ...(JSON.parse(raw) as Partial<AbyssSettings>) };
  } catch {
    // 読めなければ初めの値で動かす
  }
  return { ...DEFAULT_SETTINGS, calm };
}

// サーバーで作る HTML と合わせるため、localStorage は画面に出たあとに読む（それまでは loaded が false）
export function useAbyssSettings() {
  const [settings, setSettings] = useState<AbyssSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 画面に出たあとに一度だけ、このブラウザの設定を読む
    setSettings(readSettings());
    setLoaded(true);
  }, []);

  const updateSettings = useCallback((patch: Partial<AbyssSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(ABYSS_SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // 保存できなくても、この回は変えた設定で動かす
      }
      return next;
    });
  }, []);

  return { settings, loaded, updateSettings };
}
