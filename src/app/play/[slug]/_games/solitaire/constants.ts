// 得点: 場札の裏のカードが表になったとき
export const FLIP_POINTS = 5;
// 得点: 組札に置いたとき（同じカードは1回だけ。出し入れを繰り返して稼げないようにする）
export const FOUNDATION_POINTS = 10;
// 得点: 1回の配りをクリアしたとき
export const CLEAR_BONUS = 1000;
// 得点: クリアしたとき、残り時間1秒ごとの点（1秒未満は切り上げ）
export const TIME_BONUS_PER_SECOND = 10;

// 1回の配りの制限時間（秒）。過ぎたらゲーム終了
export const TIME_LIMIT_SECONDS = 300;
// 残り時間がこの秒数を切ったら、時間の表示を赤くして毎秒音を鳴らす
export const WARNING_SECONDS = 10;

// 配りづくり: 解けるかを調べるときに見る盤面の数の上限と、配り直しの上限（2000 で約3分の2の配りが解けると確かめられ、1回の配りづくりは最大 60ms ほど）。
// 上限までに解けると確かめられなかった配りは使わない
export const SOLVER_NODE_LIMIT = 2000;
export const DEAL_ATTEMPTS = 40;

// クリアしてから次の配りに進むまで（ms）
export const STAGE_CLEAR_DELAY_MS = 2000;
// 時間切れ・終了してから、リザルトを出すまで（ms）
export const GAME_OVER_DELAY_MS = 1200;
// 裏のカードがなくなったあと、組札へ自動で片付けるときの1枚ごとの間隔（ms）
export const AUTO_COMPLETE_STEP_MS = 90;

// クリアしたときに舞う紙吹雪の数
export const CONFETTI_COUNT = 48;

// カードの縦横比（高さ ÷ 幅）
export const CARD_ASPECT = 1.4;
// 場札を重ねるときのずらし幅（カードの高さに対する割合）。列が長くて盤面に収まらないときは、表のカードの幅を詰める
export const FACE_DOWN_OFFSET = 0.12;
export const FACE_UP_OFFSET = 0.3;
// 盤面の高さ（幅に対する割合）
export const BOARD_ASPECT = 1.25;
// 押してから離すまでにこれ以上動かなければ、タップ（置ける場所へ自動で動かす）として扱う（px）
export const TAP_TOLERANCE_PX = 8;
// カードが動くアニメーションの長さ（ms）
export const MOVE_ANIMATION_MS = 180;
// 「終了」を押してから、もう一度押すと終了する受付時間（ms）
export const GIVE_UP_CONFIRM_MS = 3000;
