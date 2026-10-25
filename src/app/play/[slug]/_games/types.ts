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
};

export type GameDefinition = {
  component: ComponentType<GameProps>;
  // 時間で進むゲームなど、一時停止できるか（外枠に一時停止ボタンを出し、タブを離れたら自動で止める）
  pausable: boolean;
  // 盤面の大きさ。compact は最大 480px、wide は画面の高さに収まる範囲で最大 720px
  size: "compact" | "wide";
  // 盤面の下に出す操作説明
  controls: {
    pointer: string;
    touch: string;
  };
};
