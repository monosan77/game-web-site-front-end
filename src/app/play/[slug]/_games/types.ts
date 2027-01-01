import type { ComponentType } from "react";

export type Direction = "up" | "down" | "left" | "right";

// プレイ画面の外枠（スコア表示・一時停止・リザルト・スコア送信）とゲーム本体の間の取り決め
export type GameProps = {
  // スコアが変わるたびに呼ぶ
  onScoreChange: (score: number) => void;
  // ゲーム終了時に最終スコアで1回だけ呼ぶ
  onGameOver: (score: number) => void;
  // 一時停止中か（GameDefinition の pausable が true のゲームのみ。停止中は時間を進めず操作も受け付けない）
  paused: boolean;
  // このプレイがランキングに入るか（初めは true）。ランキングのないモード（ミニゴルフのステージなど）を選んだら false にする。
  // false の間、外枠はスコア欄を隠す。ゲームは onScoreChange・onGameOver を呼ばない
  onRankedChange: (ranked: boolean) => void;
};

export type PauseKeys = { keys: string[]; label: string };

export type GameDefinition = {
  component: ComponentType<GameProps>;
  // 時間で進むゲームなど、一時停止できるか（外枠に一時停止ボタンを出し、タブを離れたら自動で止める）
  pausable: boolean;
  // 一時停止のキー（KeyboardEvent.key）と、一時停止中に出す案内のキー名。未指定ならスペース / P キー
  pauseKeys?: PauseKeys;
  // 盤面の大きさ。compact は最大 480px、wide は画面の高さに収まる範囲で最大 720px、
  // full は最大 1080px（横に長い盤面向け。高さに収めるのはゲーム側で行う）、
  // screen はヘッダーの下を余白なしで全部使う（操作説明も出さない。遊び方はゲームの中で見せ、スクロールもゲーム側で行う）
  size: "compact" | "wide" | "full" | "screen";
  // 効果音があるか（ヘッダーに音のオン・オフボタンを出す。鳴らすときは _sound の設定に従う）
  sound?: boolean;
  // BGM があるか（一時停止の画面に BGM のオン・オフを出す。流すのは _sound/bgm.ts の useBgm）
  music?: boolean;
  // 盤面の下に出す操作説明
  controls: {
    pointer: string;
    touch: string;
  };
};
