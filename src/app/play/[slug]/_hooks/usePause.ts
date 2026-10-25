import { useCallback, useEffect, useState } from "react";

const PAUSE_KEYS = [" ", "p", "P"];

// 一時停止の状態。enabled が false（一時停止できないゲーム・ゲーム終了後）の間は止めない
export function usePause(enabled: boolean) {
  const [paused, setPaused] = useState(false);

  const toggle = useCallback(() => setPaused((prev) => !prev), []);

  // スペース / P キーで切り替える
  useEffect(() => {
    if (!enabled) {
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      // ボタン上のスペースはボタンのクリックとして扱われるため、二重に切り替えない。入力欄への入力も対象外
      const target = event.target;
      if (
        target instanceof HTMLButtonElement ||
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        !PAUSE_KEYS.includes(event.key)
      ) {
        return;
      }
      // スペースでページがスクロールしないようにする
      event.preventDefault();
      toggle();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled, toggle]);

  // 別のタブやアプリに切り替えたら自動で止める
  useEffect(() => {
    if (!enabled) {
      return;
    }
    function handleVisibilityChange() {
      if (document.hidden) {
        setPaused(true);
      }
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [enabled]);

  return { paused: enabled && paused, toggle, reset: () => setPaused(false) };
}
