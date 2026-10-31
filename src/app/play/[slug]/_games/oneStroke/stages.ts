export type StageDef = {
  cols: number;
  rows: number;
  // 壁の数（この範囲からランダムに決める）
  minWalls: number;
  maxWalls: number;
  // 制限時間（秒）
  timeLimit: number;
  name: string;
};

// ステージの並び。スマホ（幅 390px 前後）で1マス 45px 以上を保てるよう、盤面は最大 7 列 × 8 行にしている。
// 最後のステージのあとは、同じ盤面が「エンドレス」として続く
export const STAGES: StageDef[] = [
  { cols: 4, rows: 4, minWalls: 1, maxWalls: 2, timeLimit: 30, name: "ウォームアップ" },
  { cols: 5, rows: 5, minWalls: 2, maxWalls: 3, timeLimit: 40, name: "すこし広く" },
  { cols: 5, rows: 6, minWalls: 2, maxWalls: 4, timeLimit: 45, name: "たてなが" },
  { cols: 6, rows: 6, minWalls: 3, maxWalls: 5, timeLimit: 55, name: "まわり道" },
  { cols: 6, rows: 7, minWalls: 3, maxWalls: 5, timeLimit: 60, name: "じぐざぐ" },
  { cols: 7, rows: 7, minWalls: 4, maxWalls: 6, timeLimit: 70, name: "ひろびろ" },
  { cols: 7, rows: 8, minWalls: 4, maxWalls: 7, timeLimit: 80, name: "エキスパート" },
];

// 最初に遊ぶステージ。動作確認で後半のステージから始めたいときに変える（公開時は 1）
export const START_STAGE = 1;

const ENDLESS_NAME = "エンドレス";

// ステージ番号（1 始まり）の定義
export function stageAt(stage: number): StageDef {
  if (stage <= STAGES.length) {
    return STAGES[stage - 1];
  }
  return { ...STAGES[STAGES.length - 1], name: ENDLESS_NAME };
}
