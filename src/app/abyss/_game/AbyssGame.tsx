"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { dotGothic } from "@/components/abyss/font";
import { trackEvent } from "@/lib/analytics";
import { createAbyssGrave, getAbyssGraves, getMyAbyssGraves, setAbyssName, takeAbyssGrave } from "@/services/abyss";
import { recordPlay } from "@/services/contents";
import { startAbyss } from "./engine";
import { PauseMenu } from "./PauseMenu";
import { type AbyssRecord, TitleScreen } from "./TitleScreen";
import { useAbyssCloudSave } from "./useAbyssCloudSave";
import { useAbyssSettings } from "./useAbyssSettings";
import "./abyss.css";

// ゲームの進み具合を覚えておくキー（engine.ts の KEY と同じ）
const SAVE_KEY = "pikopla-abyss-v1";

type Controller = ReturnType<typeof startAbyss>;
// ゲーム本体が呼ぶ、みんなの墓標の API（src/services/abyss.ts）
const ABYSS_NET = {
  graves: getAbyssGraves,
  create: createAbyssGrave,
  take: takeAbyssGrave,
  myGraves: getMyAbyssGraves,
  setName: setAbyssName,
};
// 確認用モード（チート・確認用のキー）は、環境変数 NEXT_PUBLIC_ABYSS_DEBUG=true のときだけ使える。
// ローカルでは .env.local に書く。本番の build には渡さないので、本番では出ない
const ALLOW_DEBUG = process.env.NEXT_PUBLIC_ABYSS_DEBUG === "true";

// 保存があるか、あれば最も深く潜った階と潜った回数
function readRecord(): { hasSave: boolean; record: AbyssRecord | null } {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (raw === null) return { hasSave: false, record: null };
    const save = JSON.parse(raw) as Partial<AbyssRecord>;
    return { hasSave: true, record: { deepest: save.deepest ?? 0, runs: save.runs ?? 0 } };
  } catch {
    return { hasSave: false, record: null };
  }
}

// 深淵の墓標の画面。決まった id の要素を出しておき、ゲーム本体（engine.ts）がその中を書き換えて動かす。
// 開いたときはスタート画面を重ねて出し、その間はゲームのキー入力を止めておく
export function AbyssGame() {
  const rootRef = useRef<HTMLDivElement>(null);
  const ctlRef = useRef<Controller | null>(null);
  const { settings, loaded, updateSettings } = useAbyssSettings();
  const [onTitle, setOnTitle] = useState(true);
  // 「データを消して最初から」で増やし、ゲーム本体の要素を作り直して起動し直す
  const [generation, setGeneration] = useState(0);
  const [save, setSave] = useState<{ hasSave: boolean; record: AbyssRecord | null }>({ hasSave: false, record: null });
  const [debug, setDebug] = useState(false);
  const [weekText, setWeekText] = useState("");
  const [fullscreen, setFullscreen] = useState(false);
  // ゲーム中に Esc で一時停止している
  const [paused, setPaused] = useState(false);
  // ログインしている人の進み具合をサーバーにも保存する。サーバーの進み具合を使うときは、起動し直して読み込む
  const reload = useCallback(() => setGeneration((g) => g + 1), []);
  const cloud = useAbyssCloudSave(reload);
  const notifyPersistRef = useRef(cloud.notifyPersist);
  useEffect(() => {
    notifyPersistRef.current = cloud.notifyPersist;
  }, [cloud.notifyPersist]);

  // ほかのゲームと同じように、プレイ回数を数え、「ゲームを開いた」を送る。数えられなくても遊べるので、失敗は無視する（開発時の StrictMode で2回走っても1回だけ）
  const trackedRef = useRef(false);
  useEffect(() => {
    if (trackedRef.current) return;
    trackedRef.current = true;
    recordPlay("abyss").catch(() => {});
    trackEvent("play_content", { content_slug: "abyss", content_type: "GAME" });
  }, []);

  useEffect(() => {
    if (!rootRef.current) return;
    // 音量と揺れの設定は、下の effect で渡す
    const ctl = startAbyss(rootRef.current, {
      allowDebug: ALLOW_DEBUG,
      net: ABYSS_NET,
      onPersist: () => notifyPersistRef.current(),
      onDive: ({ floor, runs }: { floor: number; runs: number }) =>
        trackEvent("abyss_dive", { start_floor: floor, run_number: runs }),
      onRunEnd: ({ result, floor }: { result: "return" | "death" | "abandon"; floor: number }) =>
        trackEvent("abyss_run_end", { result, floor }),
      onPause: () => {
        setPaused(true);
      },
      // 拠点の「スタート画面へ」。最も深く潜った階などを読み直してから出す
      onTitle: () => {
        setSave(readRecord());
        setOnTitle(true);
      },
    });
    ctlRef.current = ctl;
    setDebug(ctl.isDebug());
    setWeekText(ctl.weekText());
    setSave(readRecord());
    return () => {
      ctl.stop();
      ctlRef.current = null;
    };
  }, [generation]);

  useEffect(() => {
    ctlRef.current?.setDefaultName(cloud.nickname);
  }, [cloud.nickname, generation]);

  useEffect(() => {
    ctlRef.current?.setVolume(settings.volume);
    ctlRef.current?.setBgm(settings.bgm);
    ctlRef.current?.setCalm(settings.calm);
    ctlRef.current?.setMapMode(settings.mapMode);
  }, [settings, generation]);

  // スタート画面を閉じたあとで入力を受け付ける（「続きから」を押した Enter で、拠点からすぐ潜らないように）
  // 一時停止のメニューを出している間も、ゲームのキー入力を止める
  useEffect(() => {
    ctlRef.current?.setInput(!onTitle && !paused && !cloud.conflict);
  }, [onTitle, paused, cloud.conflict, generation]);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement !== null);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const start = useCallback(() => setOnTitle(false), []);

  const resume = useCallback(() => {
    setPaused(false);
    ctlRef.current?.resume();
  }, []);

  const abandon = useCallback(() => {
    ctlRef.current?.abandon();
    setPaused(false);
  }, []);

  const changeDebug = useCallback((on: boolean) => {
    ctlRef.current?.setDebug(on);
    setDebug(on);
  }, []);

  const changeFullscreen = useCallback((on: boolean) => {
    if (on) document.documentElement.requestFullscreen().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, []);

  const resetSave = useCallback(() => {
    try {
      window.localStorage.removeItem(SAVE_KEY);
    } catch {
      // 消せなくても、起動し直した回は初めからにはならないが、画面は動かし続ける
    }
    setGeneration((g) => g + 1);
  }, []);

  return (
    <div className={`abyss ${dotGothic.variable}`}>
      <div key={generation} ref={rootRef} id="abyss-app" inert={onTitle || paused || cloud.conflict !== null}>
        <header>
          <h1>
            深淵の墓標<small>PC推奨</small>
          </h1>
          <div id="hud">
            <span id="dbgTag">確認用モード</span>
            <span id="hearts"></span>
            <span>
              地下 <b id="hFloor">-</b> 階
            </span>
            <span id="hW"></span>
            <span>
              所持金 <b id="hGold">0</b>
            </span>
            <span>
              回復薬 <b id="hPot">0</b>
            </span>
            <span id="hBless" style={{ display: "none" }}></span>
            <span title="1 地図の巻物・2 たいまつ・3 帰還の札">
              道具 <b id="hTool"></b>
            </span>
            <span className="bank">
              持ち帰った金 <b id="hBank">0</b>
            </span>
          </div>
        </header>
        <div id="stage">
          <canvas id="cv"></canvas>
          <ul id="log"></ul>
          <div id="prompt"></div>
          <div id="tip" role="status"></div>
          <div id="card"></div>
          <div id="confirm" role="alertdialog" aria-modal="true" aria-labelledby="confirm-q"></div>
          <div id="banner"></div>
          <div id="bossbar">
            <div className="bn"></div>
            <div className="bm">
              <div></div>
            </div>
          </div>
          <div id="maphint">
            <span id="mapTitle"></span>　<span style={{ color: "#fff" }}>■階段</span>{" "}
            <span style={{ color: "#8fd3ff" }}>■帰還</span> <span style={{ color: "#ffd36b" }}>■宝箱</span>{" "}
            <span style={{ color: "#c9a8ff" }}>■祭壇</span> <span style={{ color: "#ffd36b" }}>■出来事</span>{" "}
            <span style={{ color: "#9ac8e8" }}>■墓標</span>{" "}
            <span id="mapFoe" style={{ color: "#ff5f5f" }}>
              ■敵
            </span>{" "}
            <span style={{ color: "#7be07b" }}>■自分</span>
          </div>
          <div className="ov" id="ov">
            <div className="panel" id="panel"></div>
          </div>
        </div>
        <footer>
          <span>
            <kbd>WASD</kbd>/<kbd>矢印</kbd> 移動
          </span>
          <span>
            <kbd>J</kbd>/<kbd>Space</kbd>/クリック 攻撃
          </span>
          <span>
            <kbd>Shift</kbd>/<kbd>K</kbd> 回避
          </span>
          <span>
            <kbd>E</kbd> 調べる・開ける・階段・帰還
          </span>
          <span>
            <kbd>I</kbd>/<kbd>Tab</kbd> 持ち物
          </span>
          <span>
            <kbd>Q</kbd> 回復薬
          </span>
          <span>
            <kbd>1</kbd>/<kbd>2</kbd>/<kbd>3</kbd> 道具
          </span>
          <span>
            <kbd>M</kbd> 地図
          </span>
          <span>
            <kbd>Esc</kbd> 一時停止・設定
          </span>
          <span id="dbgKeys" style={{ display: "none", color: "#ff9a3a" }}>
            確認用：<kbd>N</kbd> すぐ下の階へ　<kbd>G</kbd> 無敵　<kbd>L</kbd> 伝説を落とす　<kbd>H</kbd> 敵を出す　
            <kbd>B</kbd> 祭壇を出す　<kbd>U</kbd> エリートを出す　<kbd>V</kbd> 部屋の出来事を出す　<kbd>Y</kbd> 金 +500
          </span>
        </footer>
      </div>
      {paused && !onTitle && (
        <PauseMenu
          settings={settings}
          onSettingsChange={updateSettings}
          fullscreen={fullscreen}
          onFullscreenChange={changeFullscreen}
          onResume={resume}
          onAbandon={abandon}
        />
      )}
      {onTitle && (
        <TitleScreen
          loaded={loaded && cloud.ready && !cloud.conflict}
          hasSave={save.hasSave}
          record={save.record}
          weekText={weekText}
          settings={settings}
          onSettingsChange={updateSettings}
          allowDebug={ALLOW_DEBUG}
          debug={debug}
          onDebugChange={changeDebug}
          fullscreen={fullscreen}
          onFullscreenChange={changeFullscreen}
          onStart={start}
          onReset={resetSave}
        />
      )}
      {cloud.conflict && (
        <div className="abyss-title-layer abyss-conflict">
          <section aria-labelledby="abyss-conflict" className="abyss-title-panel">
            <h2 id="abyss-conflict">どちらの記録で続けますか？</h2>
            <p>
              このブラウザと、ほかの場所（サーバーに保存した記録）の両方で、別々に遊んだ記録があります。選ばなかったほうは消えます。
            </p>
            <div className="choices">
              {(
                [
                  ["このブラウザの記録", cloud.conflict.local, cloud.chooseLocal],
                  ["サーバーの記録", cloud.conflict.server, cloud.chooseServer],
                ] as const
              ).map(([label, s, choose]) => (
                <button key={label} type="button" onClick={() => void choose()}>
                  <b>{label}</b>
                  <small>
                    最も深く 地下{s.deepest}階・{s.runs}回・持ち帰った金 {s.bank}
                  </small>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
