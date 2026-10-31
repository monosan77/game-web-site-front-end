// 得点: クリアしたとき、通ったマス1つごとの点
export const CELL_POINTS = 10;
// 得点: クリアしたとき、残り時間1秒ごとの点（1秒未満は切り上げ）
export const TIME_BONUS_PER_SECOND = 10;

// 残り時間がこの秒数を切ったら、時間の表示を赤くして毎秒音を鳴らす
export const WARNING_SECONDS = 5;

// 盤面づくり: 1回の答え探しで調べる道の数の上限と、壁の置き直しの上限
export const SEARCH_BUDGET = 4000;
export const GENERATE_ATTEMPTS = 300;

// クリアしてから次のステージに進むまで（ms）
export const STAGE_CLEAR_DELAY_MS = 1500;
// 時間切れになってから、リザルトを出すまで（ms）
export const GAME_OVER_DELAY_MS = 1200;
