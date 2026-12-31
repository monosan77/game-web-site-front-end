// スピードの調整用の値

// 手札として表に並べる枚数
export const HAND_SIZE = 4;
// 台札（まん中の山）の数
export const PILE_COUNT = 2;

// 相手の並び（勝ち抜く順）。thinkMs は、出せる札があるときに1枚出すまでの平均の時間（ms）。短いほど強い
export const RIVALS = [
  { key: "snail", name: "かたつむり", thinkMs: 4200 },
  { key: "turtle", name: "かめ", thinkMs: 3300 },
  { key: "panda", name: "パンダ", thinkMs: 2650 },
  { key: "rat", name: "ねずみ", thinkMs: 2150 },
  { key: "dog", name: "いぬ", thinkMs: 1800 },
  { key: "cat", name: "ねこ", thinkMs: 1500 },
  { key: "squirrel", name: "りす", thinkMs: 1250 },
  { key: "rabbit", name: "うさぎ", thinkMs: 1080 },
  { key: "bird", name: "つばめ", thinkMs: 880 },
  { key: "zap", name: "いなずま", thinkMs: 700 },
] as const;
export type RivalKey = (typeof RIVALS)[number]["key"];

// 何回負けたら終わりか。最後の1枚が出せずに負ける運の悪さがあるので、1回はやり直せるようにしている
export const LIVES = 2;

// 考える時間のばらつき（平均の何倍から何倍まで）
export const THINK_SPREAD: readonly [min: number, max: number] = [0.7, 1.3];
// 出せる札がなかった相手が、出せるようになってから動くまでの最短の時間（平均に対する割合）
export const THINK_REACTION = 0.45;
// 自分に出せる札がない間は、遅い相手もこの平均時間（ms）で動く。何秒も待たされてテンポが落ちるのを防ぐ
export const WAITED_THINK_MS = 1300;
// この相手（0 始まり）から、続けて出せる札を選ぶようになる
export const SMART_FROM = 5;

// 点数（どれも「何人目か」を掛ける）
export const POINTS_PER_CARD = 10;
export const POINTS_WIN = 300;
// 勝ったとき、相手に残っている札1枚あたり
export const POINTS_PER_LEFT = 20;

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

// 負け（または全員に勝った）の表示を見せてからリザルトを出すまで
export const GAME_OVER_DELAY_MS = 2400;
