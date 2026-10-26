import { useEffect, useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { MAX_ITEMS, MAX_LABEL_LENGTH } from "@/app/play/[slug]/_tools/roulette/constants";
import { parseItems } from "@/app/play/[slug]/_tools/roulette/logic";

type ItemListEditorProps = {
  items: string[];
  // 盤面での色（items の番号 → 色）。盤面に出ていない欄（空・外した項目）は undefined
  colors: Map<number, string>;
  excluded: number[];
  disabled: boolean;
  onUpdate: (index: number, label: string) => void;
  // at の位置に欄を足し、足した数を返す
  onInsert: (at: number, labels: string[]) => number;
  onRemove: (index: number) => void;
};

// 項目を1つずつの入力欄で編集する。
// Enter で下に欄を足して移る、空の欄で Backspace を押すとその欄を消して上に移る、複数行の貼り付けは行ごとの項目に分ける
export function ItemListEditor({ items, colors, excluded, disabled, onUpdate, onInsert, onRemove }: ItemListEditorProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  // 描画が終わってから入力欄に移る（足した欄はまだ DOM にないため）
  const focusRef = useRef<{ index: number; caret: "start" | "end" } | null>(null);
  useEffect(() => {
    const target = focusRef.current;
    if (!target) return;
    focusRef.current = null;
    const input = inputRefs.current[target.index];
    if (!input) return;
    input.focus();
    const position = target.caret === "end" ? input.value.length : 0;
    input.setSelectionRange(position, position);
  });

  const full = items.length >= MAX_ITEMS;

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    // 日本語入力の変換を確定する Enter は無視する
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (onInsert(index + 1, [""]) > 0) {
        focusRef.current = { index: index + 1, caret: "start" };
      } else if (index + 1 < items.length) {
        // 上限に達していたら、次の欄へ移るだけにする
        inputRefs.current[index + 1]?.focus();
      }
    } else if (event.key === "Backspace" && items[index] === "" && items.length > 1) {
      event.preventDefault();
      onRemove(index);
      focusRef.current = { index: Math.max(0, index - 1), caret: "end" };
    } else if (event.key === "ArrowDown" && index + 1 < items.length) {
      event.preventDefault();
      inputRefs.current[index + 1]?.focus();
    } else if (event.key === "ArrowUp" && index > 0) {
      event.preventDefault();
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    const text = event.clipboardData.getData("text");
    if (!text.includes("\n")) return;
    event.preventDefault();
    const lines = parseItems(text.replace(/\r\n?/g, "\n")).map((line) => line.slice(0, MAX_LABEL_LENGTH));
    if (lines.length === 0) return;
    // 空の欄に貼ったら、その欄を1行目にする。文字のある欄に貼ったら、その下に足す
    if (items[index].trim() === "") {
      onUpdate(index, lines[0]);
      const added = onInsert(index + 1, lines.slice(1));
      focusRef.current = { index: index + added, caret: "end" };
    } else {
      const added = onInsert(index + 1, lines);
      focusRef.current = { index: index + Math.max(added, 0), caret: "end" };
    }
  }

  function addAtEnd() {
    if (onInsert(items.length, [""]) > 0) {
      focusRef.current = { index: items.length, caret: "start" };
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <ol className="flex max-h-[360px] flex-col gap-1.5 overflow-y-auto pr-1">
        {items.map((item, i) => {
          const color = colors.get(i);
          const isExcluded = excluded.includes(i);
          return (
            <li key={i} className="flex items-center gap-2">
              <span
                aria-hidden
                className="size-3 shrink-0 rounded-full border border-slate-300"
                style={{ backgroundColor: color ?? "transparent" }}
              />
              <span className="w-5 shrink-0 text-right text-xs font-bold text-muted-foreground tabular-nums">{i + 1}</span>
              <input
                ref={(el) => {
                  inputRefs.current[i] = el;
                }}
                value={item}
                maxLength={MAX_LABEL_LENGTH}
                disabled={disabled}
                placeholder="項目を入力"
                aria-label={`項目 ${i + 1}`}
                enterKeyHint={full ? "next" : "enter"}
                onChange={(e) => onUpdate(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                onPaste={(e) => handlePaste(i, e)}
                className={cn(
                  "min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2 text-base text-foreground disabled:opacity-60",
                  isExcluded && "text-muted-foreground line-through",
                )}
              />
              {isExcluded && <span className="shrink-0 text-xs font-bold text-muted-foreground">外した</span>}
              <button
                type="button"
                onClick={() => onRemove(i)}
                disabled={disabled}
                aria-label={`項目 ${i + 1} を消す`}
                className="flex size-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        onClick={addAtEnd}
        disabled={disabled || full}
        className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-border py-2 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
      >
        <Plus size={16} />
        {full ? `項目は${MAX_ITEMS}個までです` : "項目を追加"}
      </button>
    </div>
  );
}
