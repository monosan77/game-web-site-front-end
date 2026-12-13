"use client";

import { useEffect, useRef, useState } from "react";
import { BackButton, HowToPanel, SettingsFields } from "./TitleScreen";
import type { AbyssSettings } from "./useAbyssSettings";

type View = "menu" | "howto" | "settings";

type Props = {
  settings: AbyssSettings;
  onSettingsChange: (patch: Partial<AbyssSettings>) => void;
  fullscreen: boolean;
  onFullscreenChange: (on: boolean) => void;
  onResume: () => void;
};

// ゲーム中に Esc で開く一時停止のメニュー。続ける・遊び方・設定（音量など）を出す。
// 遊び方・設定では Esc でメニューに戻り、メニューで Esc を押すとゲームに戻る
export function PauseMenu({ onResume, ...fields }: Props) {
  const [view, setView] = useState<View>("menu");
  const resumeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (view === "menu") resumeRef.current?.focus();
  }, [view]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (view === "menu") onResume();
      else setView("menu");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, onResume]);

  return (
    <div className={`abyss-title abyss-pause${fields.settings.calm ? " calm" : ""}`}>
      {view === "menu" && (
        <div className="abyss-title-layer">
          <section aria-labelledby="abyss-pause" className="abyss-title-panel abyss-pause-panel">
            <h2 id="abyss-pause">一時停止</h2>
            <nav aria-label="一時停止のメニュー" className="abyss-title-nav">
              <button ref={resumeRef} type="button" className="mi main" onClick={onResume}>
                続ける<span className="key">Esc</span>
              </button>
              <button type="button" className="mi" onClick={() => setView("howto")}>
                遊び方
              </button>
              <button type="button" className="mi" onClick={() => setView("settings")}>
                設定
              </button>
            </nav>
          </section>
        </div>
      )}
      {view === "howto" && <HowToPanel onClose={() => setView("menu")} />}
      {view === "settings" && (
        <div className="abyss-title-layer">
          <section aria-labelledby="abyss-pause-settings" className="abyss-title-panel">
            <h2 id="abyss-pause-settings">設定</h2>
            <SettingsFields {...fields} />
            <BackButton onClose={() => setView("menu")} />
          </section>
        </div>
      )}
    </div>
  );
}
