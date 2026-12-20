"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ABYSS_KEYS, ABYSS_TITLE } from "@/app/abyss/_constants/entry";
import { ROUTES } from "@/constants/routes";
import { TitleArt } from "./TitleArt";
import type { AbyssMapMode, AbyssSettings } from "./useAbyssSettings";

const MAP_MODES: { value: AbyssMapMode; label: string }[] = [
  { value: "corner", label: "右上に小さく" },
  { value: "center", label: "中央に薄く" },
  { value: "off", label: "出さない" },
];

export type AbyssRecord = { deepest: number; runs: number };

type View = "menu" | "howto" | "settings";

type Props = {
  // localStorage を読み終えたか。読む前はメニューを出さない（「はじめる」と「続きから」が入れ替わって見えないように）
  loaded: boolean;
  // ゲームの進み具合が保存されているか
  hasSave: boolean;
  record: AbyssRecord | null;
  weekText: string;
  settings: AbyssSettings;
  onSettingsChange: (patch: Partial<AbyssSettings>) => void;
  // 確認用モードを出すか（環境変数 NEXT_PUBLIC_ABYSS_DEBUG=true のときだけ）
  allowDebug: boolean;
  debug: boolean;
  onDebugChange: (on: boolean) => void;
  fullscreen: boolean;
  onFullscreenChange: (on: boolean) => void;
  onStart: () => void;
  onReset: () => void;
};

// ゲームの画面を開いたときのスタート画面。メニュー（続きから・遊び方・設定・サイトへ戻る）と、遊び方・設定の枠を出す
export function TitleScreen(props: Props) {
  const { loaded, hasSave, record, weekText, settings, onStart } = props;
  const [view, setView] = useState<View>("menu");
  const startRef = useRef<HTMLButtonElement>(null);

  // メニューに戻ったら「続きから」を選んだ状態にして、Enter ですぐ始められるようにする
  useEffect(() => {
    if (loaded && view === "menu") startRef.current?.focus();
  }, [loaded, view]);

  // Esc で遊び方・設定を閉じる。メニューで何も選んでいないときの Enter は「続きから」
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && view !== "menu") setView("menu");
      const focused = document.activeElement;
      if (
        e.key === "Enter" &&
        view === "menu" &&
        loaded &&
        !(focused instanceof HTMLButtonElement || focused instanceof HTMLAnchorElement)
      ) {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, loaded, onStart]);

  return (
    <div className={`abyss-title${settings.calm ? " calm" : ""}`}>
      <TitleArt />

      {view === "menu" && (
        <div className="abyss-title-menu">
          <p className="abyss-title-brand">PIKOPLA</p>
          <h2 className="abyss-title-name">{ABYSS_TITLE}</h2>
          <p className="abyss-title-lead">倒れた人の墓標が、あなたの深淵に残る</p>
          {loaded && (
            <nav aria-label="メニュー" className="abyss-title-nav">
              <button ref={startRef} type="button" className="mi main" onClick={onStart}>
                {hasSave ? "続きから" : "はじめる"}
                <span className="key">Enter</span>
              </button>
              {record && record.runs > 0 && (
                <p className="abyss-title-record">
                  最も深く潜った階 地下{record.deepest}階・潜った回数 {record.runs}回
                </p>
              )}
              <button type="button" className="mi" onClick={() => setView("howto")}>
                遊び方
              </button>
              <button type="button" className="mi" onClick={() => setView("settings")}>
                設定
              </button>
              <Link href={ROUTES.abyss} className="mi back">
                サイトへ戻る
              </Link>
            </nav>
          )}
          {weekText && <p className="abyss-title-week">今週の深淵 {weekText}</p>}
        </div>
      )}

      {view === "howto" && <HowToPanel onClose={() => setView("menu")} />}
      {view === "settings" && <SettingsPanel {...props} onClose={() => setView("menu")} />}
    </div>
  );
}

export function HowToPanel({ onClose }: { onClose: () => void }) {
  return (
    <div className="abyss-title-layer">
      <section aria-labelledby="abyss-howto" className="abyss-title-panel">
        <h2 id="abyss-howto">遊び方</h2>
        <p className="lead">
          地下へ潜って武器と金を集め、帰還の輪で地上へ持ち帰る。倒れると、その回に拾った物はその場の墓標に残る。
        </p>
        <dl className="abyss-title-keys">
          {ABYSS_KEYS.map((key) => (
            <div key={key.label}>
              <dt>{key.label}</dt>
              <dd>
                <kbd>{key.keys}</kbd>
              </dd>
            </div>
          ))}
        </dl>
        <BackButton onClose={onClose} />
      </section>
    </div>
  );
}

type ResetStep = "idle" | "confirm" | "final" | "done";

function SettingsPanel({
  allowDebug,
  debug,
  onDebugChange,
  onReset,
  onClose,
  ...props
}: Props & { onClose: () => void }) {
  const [reset, setReset] = useState<ResetStep>("idle");

  return (
    <div className="abyss-title-layer">
      <section aria-labelledby="abyss-settings" className="abyss-title-panel">
        <h2 id="abyss-settings">設定</h2>
        <SettingsFields {...props} />
        {allowDebug && (
          <Toggle
            label="確認用モード"
            note="NEXT_PUBLIC_ABYSS_DEBUG=true のときだけ出る。本番では出ない"
            on={debug}
            onChange={onDebugChange}
          />
        )}

        <div className="reset">
          {reset === "idle" && (
            <button type="button" className="sw danger" onClick={() => setReset("confirm")}>
              データを消して最初から
            </button>
          )}
          {reset === "confirm" && (
            <>
              <p>持ち帰った金・倉庫の武器・強化・近道がすべて消えます。元に戻せません。</p>
              <div className="btns">
                <button type="button" className="sw danger" onClick={() => setReset("final")}>
                  消す
                </button>
                <button type="button" className="sw" onClick={() => setReset("idle")}>
                  やめる
                </button>
              </div>
            </>
          )}
          {reset === "final" && (
            <>
              <p>本当に消しますか？ 最後の確認です。</p>
              <div className="btns">
                <button
                  type="button"
                  className="sw danger solid"
                  onClick={() => {
                    onReset();
                    setReset("done");
                  }}
                >
                  すべて消す
                </button>
                <button type="button" className="sw" onClick={() => setReset("idle")}>
                  やめる
                </button>
              </div>
            </>
          )}
          {reset === "done" && (
            <p className="done" role="status">
              データを消しました。メニューに戻ると「はじめる」になります。
            </p>
          )}
        </div>
        <BackButton onClose={onClose} />
      </section>
    </div>
  );
}

function Toggle({
  label,
  note,
  on,
  onChange,
}: {
  label: string;
  note?: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <div className="row">
      <div>
        <div>{label}</div>
        {note && <div className="note">{note}</div>}
      </div>
      <button type="button" className="sw" aria-pressed={on} aria-label={label} onClick={() => onChange(!on)}>
        {on ? "ON" : "OFF"}
      </button>
    </div>
  );
}

export function BackButton({ onClose }: { onClose: () => void }) {
  return (
    <button type="button" className="mi back-btn" onClick={onClose}>
      戻る<span className="key">Esc</span>
    </button>
  );
}

type FieldsProps = Pick<Props, "settings" | "onSettingsChange" | "fullscreen" | "onFullscreenChange">;

// BGM と効果音の音量・揺れ・地図・全画面の設定。スタート画面の設定と、ゲーム中の一時停止の設定で使う
export function SettingsFields({ settings, onSettingsChange, fullscreen, onFullscreenChange }: FieldsProps) {
  return (
    <>
      <div className="row">
        <label htmlFor="abyss-bgm">BGM の音量</label>
        <div className="volume">
          <input
            id="abyss-bgm"
            type="range"
            min={0}
            max={100}
            step={10}
            value={settings.bgm}
            onChange={(e) => onSettingsChange({ bgm: Number(e.target.value) })}
          />
          <span>{settings.bgm}%</span>
        </div>
      </div>
      <div className="row">
        <label htmlFor="abyss-volume">効果音の音量</label>
        <div className="volume">
          <input
            id="abyss-volume"
            type="range"
            min={0}
            max={100}
            step={10}
            value={settings.volume}
            onChange={(e) => onSettingsChange({ volume: Number(e.target.value) })}
          />
          <span>{settings.volume}%</span>
        </div>
      </div>
      <Toggle
        label="画面の揺れ・光を抑える"
        note="酔いやすい人向け。ON で背景の動きも止まる"
        on={settings.calm}
        onChange={(calm) => onSettingsChange({ calm })}
      />
      <div className="row">
        <div>
          <div id="abyss-map-label">地図</div>
          <div className="note">M で大きな地図も開ける</div>
        </div>
        <div role="group" aria-labelledby="abyss-map-label" className="btns">
          {MAP_MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              className="sw"
              aria-pressed={settings.mapMode === m.value}
              onClick={() => onSettingsChange({ mapMode: m.value })}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>
      <Toggle label="全画面で遊ぶ" on={fullscreen} onChange={onFullscreenChange} />
    </>
  );
}
