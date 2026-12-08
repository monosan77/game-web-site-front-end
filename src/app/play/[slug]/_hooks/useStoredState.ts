import { useEffect, useState } from "react";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

// このブラウザに覚えておく状態（ツールの設定や、動いているタイマー、ゲームの進み具合など）。
// 保存できない環境（プライベートブラウズなど）では、ふつうの state として動く。
// SSR しないコンポーネント（_tools/registry.ts・_games/registry.ts）で使うため、初期値で localStorage を直接読む
export function useStoredState<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => read(key, fallback));

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // 保存できなくても動作は続ける
    }
  }, [key, value]);

  return [value, setValue] as const;
}
