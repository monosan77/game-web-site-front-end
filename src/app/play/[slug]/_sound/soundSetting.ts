import { useSyncExternalStore } from "react";

// 音のオン・オフ（ゲーム・ツール共通）。このブラウザに覚えておく。
// SOUND は音全体（ヘッダーのボタン）、MUSIC は BGM だけ（ほかの音楽を聞きながら遊ぶ人が、効果音を残して消せるように）
const SOUND = "playhub:sound";
const MUSIC = "playhub:music";
const listeners = new Set<() => void>();

const read = (key: string) => {
  try {
    return window.localStorage.getItem(key) !== "off";
  } catch {
    return true;
  }
};
const write = (key: string, enabled: boolean) => {
  try {
    window.localStorage.setItem(key, enabled ? "on" : "off");
  } catch {
    // 保存できなければ、今の設定のまま
  }
  listeners.forEach((listener) => listener());
};

export const isSoundEnabled = () => read(SOUND);
export const setSoundEnabled = (enabled: boolean) => write(SOUND, enabled);
export const isMusicEnabled = () => read(MUSIC);
export const setMusicEnabled = (enabled: boolean) => write(MUSIC, enabled);

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSoundEnabled(): boolean {
  return useSyncExternalStore(subscribe, isSoundEnabled, () => true);
}

export function useMusicEnabled(): boolean {
  return useSyncExternalStore(subscribe, isMusicEnabled, () => true);
}
