export type StageDef = {
  cols: number;
  rows: number;
  mines: number;
  name: string;
};

// ステージの並び。スマホ（幅 390px 前後）で1マス 35px 前後を保てるよう、盤面は最大 9 列 × 12 行にしている。
// 最後のステージのあとは、同じ盤面が「エンドレス」として続く
export const STAGES: StageDef[] = [
  { cols: 7, rows: 9, mines: 8, name: "ウォームアップ" },
  { cols: 8, rows: 10, mines: 12, name: "すこし広く" },
  { cols: 8, rows: 11, mines: 15, name: "じわじわ" },
  { cols: 9, rows: 11, mines: 17, name: "ひろびろ" },
  { cols: 9, rows: 12, mines: 20, name: "みっしり" },
  { cols: 9, rows: 12, mines: 22, name: "エキスパート" },
];

// 最初に遊ぶステージ。動作確認用に最後のステージにしている（公開前に 1 に戻す）
export const START_STAGE = STAGES.length;

const ENDLESS_NAME = "エンドレス";

// ステージ番号（1 始まり）の定義
export function stageAt(stage: number): StageDef {
  if (stage <= STAGES.length) {
    return STAGES[stage - 1];
  }
  return { ...STAGES[STAGES.length - 1], name: ENDLESS_NAME };
}
