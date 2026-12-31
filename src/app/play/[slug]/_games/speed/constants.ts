// スピードの調整用の値

// 手札として表に並べる枚数
export const HAND_SIZE = 4;
// 台札（まん中の山）の数
export const PILE_COUNT = 2;

// 選べる難易度（相手）。thinkMs は、出せる札があるときに1枚出すまでの平均の時間（ms）。短いほど強い
export const STAGES = [
  { key: "turtle", name: "かめ", label: "やさしい", thinkMs: 3400 },
  { key: "dog", name: "いぬ", label: "ふつう", thinkMs: 1900 },
  { key: "cat", name: "ねこ", label: "むずかしい", thinkMs: 1350 },
  { key: "rabbit", name: "うさぎ", label: "達人", thinkMs: 950 },
  { key: "zap", name: "いなずま", label: "最強", thinkMs: 650 },
] as const;
export type StageKey = (typeof STAGES)[number]["key"];

// 勝ったことのある難易度を覚えておく localStorage のキー
export const CLEARED_KEY = "speed:cleared";

// 考える時間のばらつき（平均の何倍から何倍まで）
export const THINK_SPREAD: readonly [min: number, max: number] = [0.7, 1.3];
// 出せる札がなかった相手が、出せるようになってから動くまでの最短の時間（平均に対する割合）
export const THINK_REACTION = 0.45;
// 自分に出せる札がない間は、遅い相手もこの平均時間（ms）で動く。何秒も待たされてテンポが落ちるのを防ぐ
export const WAITED_THINK_MS = 1300;
// この難易度（0 始まり）から、続けて出せる札を選ぶようになる
export const SMART_FROM = 2;

// 出した札1枚の点。どの難易度でも同じ（強い相手にわざと負けて稼げないようにするため）
export const POINTS_PER_CARD = 10;
// 勝ったときのボーナス。合計に難易度（1〜5）を掛ける
export const POINTS_WIN = 500;
// 相手に残っている札1枚あたり
export const POINTS_PER_LEFT = 50;
// この秒数より早く勝つと、1秒ごとに点が増える
export const BONUS_SECONDS = 90;
export const POINTS_PER_SECOND = 5;

// お手つき（おけない札を押した）で出せなくなる時間
export const LOCK_MS = 1000;
// 直前まで出せた札なら、相手に先を越されただけなのでお手つきにしない
export const GRACE_MS = 400;
// 補充されたばかりの札は、続けて押してしまっても反応しない時間
export const FRESH_MS = 220;

// 「せーの」と言ってからめくるまで（はじめ・両方とも出せなくなったとき）
export const OPENING_CALL_MS = 1300;
export const STUCK_CALL_MS = 900;
// 自分だけ出せる札があるのに動かないとき、教えるまでの時間・新しい札をめくるまでの時間
export const HINT_MS = 5000;
export const IDLE_FLIP_MS = 12000;

// 勝ち負けの表示を見せてからリザルトを出すまで
export const GAME_OVER_DELAY_MS = 2400;
