"use client";

import { useEffect, useRef } from "react";
import { dotGothic } from "@/app/abyss/_constants/font";
import { startAbyss } from "./engine";
import "./abyss.css";

// 深淵の墓標の画面。決まった id の要素を出しておき、ゲーム本体（engine.ts）がその中を書き換えて動かす
export function AbyssGame() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!rootRef.current) return;
    return startAbyss(rootRef.current);
  }, []);

  return (
    <div ref={rootRef} className={`abyss ${dotGothic.variable}`}>
      <div id="abyss-app">
        <header>
          <h1>
            深淵の墓標<small>開発中・PC推奨</small>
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
            <span className="bank">
              持ち帰った金 <b id="hBank">0</b>
            </span>
          </div>
        </header>
        <div id="stage">
          <canvas id="cv"></canvas>
          <ul id="log"></ul>
          <div id="prompt"></div>
          <div id="card"></div>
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
            <kbd>M</kbd> 地図
          </span>
          <span id="dbgKeys" style={{ display: "none", color: "#ff9a3a" }}>
            確認用：<kbd>N</kbd> すぐ下の階へ　<kbd>G</kbd> 無敵
          </span>
        </footer>
      </div>
    </div>
  );
}
