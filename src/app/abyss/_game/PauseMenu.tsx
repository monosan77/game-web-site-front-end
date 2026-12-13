"use client";

import { useEffect, useRef, useState } from "react";
import { BackButton, HowToPanel, SettingsFields } from "./TitleScreen";
import type { AbyssSettings } from "./useAbyssSettings";

type View = "menu" | "howto" | "settings" | "abandon" | "bless";

// 持っている祝福と共鳴（engine.ts の blessings() が返す形）
export type AbyssBlessings = {
  list: { k: string; name: string; desc: string; tier: string; sys: string; color: string; active: boolean }[];
  reso: { sys: string; color: string; desc: string }[];
  penalty: number;
};

type Props = {
  settings: AbyssSettings;
  onSettingsChange: (patch: Partial<AbyssSettings>) => void;
  fullscreen: boolean;
  onFullscreenChange: (on: boolean) => void;
  onResume: () => void;
  // 拠点に戻る（この回に拾った物はなくなる）
  onAbandon: () => void;
  blessings: AbyssBlessings | null;
};

// ゲーム中に Esc で開く一時停止のメニュー。続ける・遊び方・設定（音量など）を出す。
// 遊び方・設定では Esc でメニューに戻り、メニューで Esc を押すとゲームに戻る
export function PauseMenu({ onResume, onAbandon, blessings, ...fields }: Props) {
  const [view, setView] = useState<View>("menu");
  const resumeRef = useRef<HTMLButtonElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (view === "menu") resumeRef.current?.focus();
    // 確認では、うっかり Enter で消さないよう「やめる」を選んだ状態にする
    if (view === "abandon") keepRef.current?.focus();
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
              <button type="button" className="mi" onClick={() => setView("bless")}>
                祝福（{blessings?.list.length ?? 0}）
              </button>
              <button type="button" className="mi" onClick={() => setView("howto")}>
                遊び方
              </button>
              <button type="button" className="mi" onClick={() => setView("settings")}>
                設定
              </button>
              <button type="button" className="mi danger" onClick={() => setView("abandon")}>
                拠点に戻る
              </button>
            </nav>
          </section>
        </div>
      )}
      {view === "abandon" && (
        <div className="abyss-title-layer">
          <section aria-labelledby="abyss-abandon" className="abyss-title-panel abyss-pause-panel" role="alertdialog">
            <h2 id="abyss-abandon">拠点に戻りますか？</h2>
            <p className="lead">
              この回に拾った<b className="warn">金と武器はすべてなくなります</b>
              。持ち込んだ道具も戻りません。墓標は建ちません。装備している武器は手元に残ります。
            </p>
            <div className="abyss-title-nav">
              <button type="button" className="mi danger solid" onClick={onAbandon}>
                なくして拠点に戻る
              </button>
              <button ref={keepRef} type="button" className="mi" onClick={() => setView("menu")}>
                やめる<span className="key">Esc</span>
              </button>
            </div>
          </section>
        </div>
      )}
      {view === "bless" && (
        <div className="abyss-title-layer">
          <section aria-labelledby="abyss-pause-bless" className="abyss-title-panel abyss-bless-panel">
            <h2 id="abyss-pause-bless">祝福</h2>
            {blessings && blessings.list.length > 0 ? (
              <>
                <ul className="abyss-bless-list">
                  {blessings.list.map((b) => (
                    <li key={b.k} className={b.active ? undefined : "off"}>
                      <span className="sys" style={{ color: b.color }}>
                        {b.sys}・{b.tier}
                      </span>
                      <b>{b.name}</b>
                      <small>
                        {b.desc}
                        {b.active ? "" : "（今の武器では効かない）"}
                      </small>
                    </li>
                  ))}
                </ul>
                {blessings.reso.length > 0 && (
                  <ul className="abyss-bless-list reso">
                    {blessings.reso.map((r) => (
                      <li key={r.sys}>
                        <span className="sys" style={{ color: r.color }}>
                          共鳴：{r.sys}
                        </span>
                        <small>{r.desc}</small>
                      </li>
                    ))}
                  </ul>
                )}
                {blessings.penalty > 0 && <p className="lead">代償の祭壇で、最大ハート −{blessings.penalty}</p>}
              </>
            ) : (
              <p className="lead">
                まだ祝福を持っていない。祭壇で選ぶと、潜っている間だけ効く。同じ系統を2つ集めると共鳴する。
              </p>
            )}
            <BackButton onClose={() => setView("menu")} />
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
