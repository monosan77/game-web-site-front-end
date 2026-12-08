import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { primeAudio } from "@/app/play/[slug]/_sound/audio";
import { useStoredState } from "@/app/play/[slug]/_hooks/useStoredState";
import {
  DEFAULT_ITEMS,
  HISTORY_SIZE,
  MAX_ITEMS,
  MIN_ITEMS,
  SPIN_DURATION_MS,
  STORAGE_KEYS,
} from "@/app/play/[slug]/_tools/roulette/constants";
import { easeOutQuart, parseItems, pickIndex, targetRotation } from "@/app/play/[slug]/_tools/roulette/logic";
import { playFanfare, playTick } from "@/app/play/[slug]/_tools/roulette/sounds";

type RouletteSettings = {
  // 入力欄の並び（空の欄も含む。空の欄は盤面に出さない）
  items: string[];
  // 当たった項目を、次に回すときに外す（くじ引き）
  removeWinner: boolean;
  // 外した項目（items の番号）
  excluded: number[];
};

// 以前の保存形式（1行に1項目のテキスト）
type StoredSettings = Omit<RouletteSettings, "items"> & { items?: string[]; text?: string };

function normalize(stored: StoredSettings): RouletteSettings {
  return {
    items: stored.items ?? parseItems(stored.text ?? ""),
    removeWinner: stored.removeWinner,
    excluded: stored.excluded,
  };
}

// 番号 at の位置に count 個の欄を足した / 消したときに、外した項目の番号をずらす
function shiftExcluded(excluded: number[], at: number, delta: number): number[] {
  return excluded.flatMap((i) => {
    if (i < at) return [i];
    if (delta < 0 && i < at - delta) return [];
    return [i + delta];
  });
}

export type RouletteItem = { index: number; label: string };

// 回転の演出は毎フレーム変わるので、React の state ではなく ref で SVG の transform を直接書き換える
export function useRoulette(pointerRef: RefObject<HTMLDivElement | null>) {
  const wheelElementRef = useRef<SVGGElement | null>(null);
  const [stored, setStored] = useStoredState<StoredSettings>(STORAGE_KEYS.settings, {
    items: DEFAULT_ITEMS,
    removeWinner: false,
    excluded: [],
  });
  const settings = normalize(stored);
  const setSettings = useCallback(
    (update: (current: RouletteSettings) => RouletteSettings) => setStored((current) => update(normalize(current))),
    [setStored],
  );
  const [history, setHistory] = useStoredState<string[]>(STORAGE_KEYS.history, []);
  const [spinning, setSpinning] = useState(false);
  // 直前の当たり（項目の番号と名前）と、何回目の結果か（同じ項目が続けて当たったときも演出をやり直すため）
  const [result, setResult] = useState<RouletteItem | null>(null);
  const [resultCount, setResultCount] = useState(0);
  const rotationRef = useRef(0);
  const frameRef = useRef(0);

  const items = settings.items;
  const active: RouletteItem[] = items
    .map((label, index) => ({ index, label: label.trim() }))
    .filter((item) => item.label.length > 0 && !settings.excluded.includes(item.index));
  // くじ引きのとき、次に回すと外れる項目
  const pendingRemoval =
    settings.removeWinner && result !== null && !settings.excluded.includes(result.index) ? result : null;
  const nextActive = pendingRemoval ? active.filter((item) => item.index !== pendingRemoval.index) : active;
  const canSpin = !spinning && nextActive.length >= MIN_ITEMS;

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  const applyRotation = useCallback((rotation: number) => {
    rotationRef.current = rotation;
    wheelElementRef.current?.setAttribute("transform", `rotate(${rotation})`);
  }, []);

  // 盤面の要素が作り直されても、今の角度から表示する
  const wheelRef = useCallback((element: SVGGElement | null) => {
    wheelElementRef.current = element;
    element?.setAttribute("transform", `rotate(${rotationRef.current})`);
  }, []);

  const wiggle = useCallback(() => {
    const pointer = pointerRef.current;
    if (!pointer) return;
    pointer.animate([{ transform: "rotate(-18deg)" }, { transform: "rotate(0deg)" }], {
      duration: 120,
      easing: "ease-out",
    });
  }, [pointerRef]);

  const spin = useCallback(() => {
    if (!canSpin) return;
    primeAudio();
    const pool = nextActive;
    if (pendingRemoval) {
      setSettings((current) => ({ ...current, excluded: [...current.excluded, pendingRemoval.index] }));
    }
    setResult(null);
    setSpinning(true);

    const winner = pickIndex(pool.length);
    const start = rotationRef.current;
    const target = targetRotation(start, winner, pool.length);
    const segment = 360 / pool.length;
    const startTime = performance.now();
    let lastBoundary = Math.floor(start / segment);

    const frame = (now: number) => {
      const t = Math.min(1, (now - startTime) / SPIN_DURATION_MS);
      const rotation = start + (target - start) * easeOutQuart(t);
      applyRotation(rotation);
      // 項目の境目を通ったら「カチッ」
      const boundary = Math.floor(rotation / segment);
      if (boundary !== lastBoundary) {
        lastBoundary = boundary;
        playTick();
        wiggle();
      }
      if (t < 1) {
        frameRef.current = requestAnimationFrame(frame);
        return;
      }
      const item = pool[winner];
      setSpinning(false);
      setResult(item);
      setResultCount((count) => count + 1);
      setHistory((current) => [item.label, ...current].slice(0, HISTORY_SIZE));
      playFanfare();
    };
    frameRef.current = requestAnimationFrame(frame);
  }, [canSpin, nextActive, pendingRemoval, setSettings, setHistory, applyRotation, wiggle, setResult, setResultCount]);

  // プリセットなどで項目を入れ替える（外した項目と結果はリセット）
  const replaceItems = useCallback(
    (next: string[]) => {
      setSettings((current) => ({ ...current, items: next.slice(0, MAX_ITEMS), excluded: [] }));
      setResult(null);
    },
    [setSettings, setResult],
  );

  // 1つの欄を書き換える。番号は変わらないので、外した項目はそのまま
  const updateItem = useCallback(
    (index: number, label: string) => {
      setSettings((current) => ({ ...current, items: current.items.map((item, i) => (i === index ? label : item)) }));
      setResult((current) => (current?.index === index ? null : current));
    },
    [setSettings, setResult],
  );

  // 番号 at の位置に欄を足す（上限を超える分は足さない）。足した数を返す
  const insertItems = useCallback(
    (at: number, labels: string[]) => {
      const count = Math.min(labels.length, MAX_ITEMS - items.length);
      if (count <= 0) return 0;
      setSettings((current) => ({
        ...current,
        items: [...current.items.slice(0, at), ...labels.slice(0, count), ...current.items.slice(at)],
        excluded: shiftExcluded(current.excluded, at, count),
      }));
      setResult(null);
      return count;
    },
    [items.length, setSettings, setResult],
  );

  // 欄を消す。最後の1つは消さずに空にする
  const removeItem = useCallback(
    (index: number) => {
      setSettings((current) =>
        current.items.length <= 1
          ? { ...current, items: [""], excluded: [] }
          : {
              ...current,
              items: current.items.filter((_, i) => i !== index),
              excluded: shiftExcluded(current.excluded, index, -1),
            },
      );
      setResult(null);
    },
    [setSettings, setResult],
  );

  const setRemoveWinner = useCallback(
    (removeWinner: boolean) => setSettings((current) => ({ ...current, removeWinner })),
    [setSettings],
  );

  const restoreAll = useCallback(() => {
    setSettings((current) => ({ ...current, excluded: [] }));
    setResult(null);
  }, [setSettings, setResult]);

  const clearHistory = useCallback(() => setHistory([]), [setHistory]);

  return {
    settings,
    items,
    // 盤面に出す項目（くじ引きで外す予定の項目は、回すまで残す）
    active,
    spinning,
    result,
    resultCount,
    pendingRemoval,
    canSpin,
    history,
    wheelRef,
    spin,
    replaceItems,
    updateItem,
    insertItems,
    removeItem,
    setRemoveWinner,
    restoreAll,
    clearHistory,
  };
}
