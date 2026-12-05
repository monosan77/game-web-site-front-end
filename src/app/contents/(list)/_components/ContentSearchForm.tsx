"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Search, X } from "lucide-react";
import { SEARCH_ACTION, SEARCH_QUERY_NAME } from "@/constants/routes";
import { DEFAULT_SORT, SEARCH_DEBOUNCE_MS } from "@/app/contents/(list)/_constants/list";
import type { ListParams } from "@/app/contents/(list)/_utils/listParams";
import { useListNavigation } from "@/app/contents/(list)/_components/ListNavigation";
import { trackEvent } from "@/lib/analytics";

// キーワード検索
// - 入力が止まって SEARCH_DEBOUNCE_MS 経過したら自動で検索する（履歴は増やさない）
// - Enter ですぐに検索する（履歴に残す）
// - 入力を空にしたら（× ボタン含む）すぐに検索を解除する
// - 日本語の変換中は検索せず、確定してから検索する
export function ContentSearchForm({ params }: { params: ListParams }) {
  const { navigate } = useListNavigation();
  const [value, setValue] = useState(params.keyword ?? "");
  // 検索を開始した検索語（URL に反映されるまでスピナーを表示する）
  const [pendingKeyword, setPendingKeyword] = useState<string | null>(null);
  const isPending = pendingKeyword !== null && pendingKeyword !== (params.keyword ?? "");
  const [focused, setFocused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const composingRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // ヘッダーの検索などで URL の検索語が外から変わったら入力欄に反映する（入力中は上書きしない）
  const [syncedKeyword, setSyncedKeyword] = useState(params.keyword);
  if (params.keyword !== syncedKeyword) {
    setSyncedKeyword(params.keyword);
    setPendingKeyword(null);
    if (!focused) {
      setValue(params.keyword ?? "");
    }
  }

  // 画面を離れたら待機中の自動検索を取り消す
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  function clearTimer() {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  // 待ち時間の間にタブや並び順が変わっていても上書きしないよう、実行時点の URL の検索語だけを差し替える
  function search(input: string, mode: "push" | "replace") {
    clearTimer();
    const keyword = input.trim();
    const url = new URL(window.location.href);
    if ((url.searchParams.get(SEARCH_QUERY_NAME) ?? "") === keyword) {
      return;
    }
    if (keyword) {
      url.searchParams.set(SEARCH_QUERY_NAME, keyword);
    } else {
      url.searchParams.delete(SEARCH_QUERY_NAME);
    }
    url.searchParams.delete("page");
    setPendingKeyword(keyword);
    // 入力が止まったとき・Enter のときだけここに来るため、入力途中の文字は送らない
    if (keyword) {
      trackEvent("search", { search_term: keyword });
    }
    navigate(`${url.pathname}${url.search}`, { replace: mode === "replace", scroll: false });
  }

  function scheduleSearch(input: string) {
    clearTimer();
    if (input.trim() === "") {
      search(input, "replace");
      return;
    }
    timerRef.current = setTimeout(() => search(input, "replace"), SEARCH_DEBOUNCE_MS);
  }

  return (
    // JavaScript が無効な環境では通常のフォーム送信（GET）で検索できるようにしておく
    <form
      action={SEARCH_ACTION}
      role="search"
      className="relative w-full max-w-[448px]"
      onSubmit={(e) => {
        e.preventDefault();
        if (!composingRef.current) {
          search(value, "push");
        }
      }}
    >
      {params.type && <input type="hidden" name="type" value={params.type} />}
      {params.category && <input type="hidden" name="category" value={params.category} />}
      {params.sort !== DEFAULT_SORT && <input type="hidden" name="sort" value={params.sort} />}
      <Search
        size={14}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
      />
      <input
        ref={inputRef}
        type="search"
        name={SEARCH_QUERY_NAME}
        value={value}
        placeholder="タイトル・タグで検索..."
        aria-label="タイトル・タグで検索"
        onChange={(e) => {
          setValue(e.target.value);
          if (!composingRef.current) {
            scheduleSearch(e.target.value);
          }
        }}
        onCompositionStart={() => {
          composingRef.current = true;
          clearTimer();
        }}
        onCompositionEnd={(e) => {
          composingRef.current = false;
          scheduleSearch(e.currentTarget.value);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        // ブラウザ標準の × ボタンは位置を調整できないため非表示にし、右端に自前の × ボタンを置く
        className="h-full min-h-[38px] w-full rounded-full border border-border bg-card py-2.5 pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none [&::-webkit-search-cancel-button]:appearance-none"
      />
      {/* 右端：検索中はスピナー、入力があるときは × ボタン */}
      {isPending ? (
        <LoaderCircle
          size={14}
          aria-label="検索中"
          className="absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin text-muted-foreground"
        />
      ) : (
        value && (
          <button
            type="button"
            aria-label="検索キーワードを消去"
            // マウスで押したときにフォーカスを入力欄に残す（× ボタンへ移さない）
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setValue("");
              search("", "replace");
              inputRef.current?.focus();
            }}
            className="absolute right-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X size={14} />
          </button>
        )
      )}
    </form>
  );
}
