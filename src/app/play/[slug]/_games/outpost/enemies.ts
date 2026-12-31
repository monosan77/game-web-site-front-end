export type EnemyKind =
  | "rover"
  | "strider"
  | "drone"
  | "tank"
  | "mechanic"
  | "carrier"
  | "crawler"
  // 凍土から
  | "skimmer"
  | "warden"
  | "bomber"
  // 精錬所から
  | "mole"
  | "jammer"
  // 中枢から
  | "phantom"
  | "juggernaut"
  // 中ボス
  | "ram"
  | "gunship"
  | "breaker"
  | "excavator"
  | "commander"
  // 章のボス
  | "fortress"
  | "airship"
  | "crucible"
  | "overlord";

export type EnemyType = {
  name: string;
  // 特徴と、効く砲台
  text: string;
  hp: number;
  // 1秒に進むマス
  speed: number;
  gold: number;
  // 基地に入られたときに減る耐久
  damage: number;
  // 機関砲・榴弾砲のダメージを減らす割合
  armor: number;
  flying?: boolean;
  // 中ボス（elite）と、章の最後のボス（boss）
  boss?: "elite" | "boss";
  // 体の大きさ（マス）
  size: number;
  // 壊れたときに出てくる子機の数
  split?: number;
  // 回復役。every 秒ごとに、radius マス以内の仲間の体力を最大の rate だけ戻す
  heal?: { every: number; radius: number; rate: number };
  // 呼ぶ仲間
  summon?: { every: number; kind: EnemyKind; count: number };
  // 攻撃を hits 回まで受け止めるバリア。every があれば、破れてからその秒数で張り直す
  shield?: { hits: number; every?: number };
  // every 秒ごとに、time 秒のあいだ地中にもぐる（その間は攻撃が当たらない）
  burrow?: { every: number; time: number };
  // every 秒ごとに、radius マス以内の砲台を time 秒止める
  jam?: { every: number; radius: number; time: number };
  // 体力がこの割合より減ると、速さが speed 倍になる
  rage?: { below: number; speed: number };
  // radius マス以内の仲間を、rate だけ速くする
  haste?: { radius: number; rate: number };
  // 冷却で遅くならない
  coldproof?: boolean;
  // このマス数まで近づかないと、砲台が狙えない
  stealth?: number;
};

export const ENEMIES: Record<EnemyKind, EnemyType> = {
  rover: {
    name: "無人車",
    text: "ふつうの敵。どの砲台でも倒せる",
    hp: 42,
    speed: 0.9,
    gold: 6,
    damage: 1,
    armor: 0,
    size: 0.32,
  },
  strider: {
    name: "二足偵察機",
    text: "足がとても速い。冷却塔で遅くしよう",
    hp: 40,
    speed: 1.75,
    gold: 7,
    damage: 1,
    armor: 0,
    size: 0.32,
  },
  drone: {
    name: "ドローン",
    text: "道を通らず、まっすぐ基地へ飛ぶ。榴弾砲は届かない",
    hp: 34,
    speed: 0.95,
    gold: 8,
    damage: 1,
    armor: 0,
    flying: true,
    size: 0.3,
  },
  tank: {
    name: "重戦車",
    text: "機関砲と榴弾砲がほとんど効かない。電磁塔で倒そう",
    hp: 105,
    speed: 0.6,
    gold: 13,
    damage: 2,
    armor: 0.75,
    size: 0.36,
  },
  mechanic: {
    name: "修理車",
    text: "まわりの仲間を直す。早めに倒そう",
    hp: 85,
    speed: 0.75,
    gold: 14,
    damage: 1,
    armor: 0,
    size: 0.34,
    heal: { every: 2.2, radius: 1.6, rate: 0.1 },
  },
  carrier: {
    name: "輸送車",
    text: "壊すと中から子機が3機出てくる。まとめて攻撃が効く",
    hp: 210,
    speed: 0.6,
    gold: 14,
    damage: 3,
    armor: 0,
    size: 0.44,
    split: 3,
  },
  crawler: {
    name: "子機",
    text: "輸送車から出てくる、すばしこい小型機",
    hp: 26,
    speed: 1.15,
    gold: 2,
    damage: 1,
    armor: 0,
    size: 0.22,
  },
  skimmer: {
    name: "ホバー艇",
    text: "雪の上を滑る。冷却塔で遅くならない",
    hp: 62,
    speed: 1.2,
    gold: 9,
    damage: 1,
    armor: 0,
    size: 0.32,
    coldproof: true,
  },
  warden: {
    name: "防盾車",
    text: "バリアが攻撃を10回受け止める。機関砲や火炎放射器の手数で破ろう",
    hp: 90,
    speed: 0.7,
    gold: 13,
    damage: 1,
    armor: 0,
    size: 0.36,
    shield: { hits: 10 },
  },
  bomber: {
    name: "爆撃機",
    text: "装甲のある大きな空の敵。誘導弾砲で落とそう",
    hp: 170,
    speed: 0.6,
    gold: 17,
    damage: 3,
    armor: 0.35,
    flying: true,
    size: 0.42,
  },
  mole: {
    name: "掘削車",
    text: "ときどき地中にもぐり、その間は攻撃が当たらない。道の長いところで倒そう",
    hp: 110,
    speed: 0.8,
    gold: 12,
    damage: 2,
    armor: 0.2,
    size: 0.36,
    burrow: { every: 3.4, time: 1.6 },
  },
  jammer: {
    name: "妨害車",
    text: "近くの砲台を止める電波を出す。遠くから先に倒そう",
    hp: 130,
    speed: 0.65,
    gold: 17,
    damage: 1,
    armor: 0,
    size: 0.36,
    jam: { every: 6, radius: 1.7, time: 2 },
  },
  phantom: {
    name: "迷彩機",
    text: "姿を隠し、すぐ近くの砲台にしか見えない。管制塔が見破る",
    hp: 85,
    speed: 1.15,
    gold: 13,
    damage: 2,
    armor: 0,
    size: 0.34,
    stealth: 1.5,
  },
  juggernaut: {
    name: "超重戦車",
    text: "とても厚い装甲。電磁塔・加速砲・融解塔で倒そう",
    hp: 420,
    speed: 0.45,
    gold: 34,
    damage: 5,
    armor: 0.85,
    size: 0.46,
  },
  ram: {
    name: "突撃装甲車",
    text: "中ボス。体力が半分を切ると、一気に加速する",
    hp: 520,
    speed: 0.5,
    gold: 45,
    damage: 6,
    armor: 0.15,
    boss: "elite",
    size: 0.52,
    rage: { below: 0.5, speed: 1.9 },
  },
  gunship: {
    name: "武装母艦",
    text: "中ボス。空を飛びながらドローンを放つ",
    hp: 480,
    speed: 0.4,
    gold: 50,
    damage: 6,
    armor: 0,
    flying: true,
    boss: "elite",
    size: 0.55,
    summon: { every: 6, kind: "drone", count: 2 },
  },
  breaker: {
    name: "砕氷戦車",
    text: "中ボス。破ってもよみがえるバリアを張る。冷却は効かない",
    hp: 620,
    speed: 0.42,
    gold: 60,
    damage: 7,
    armor: 0.2,
    boss: "elite",
    size: 0.56,
    shield: { hits: 26, every: 9 },
    coldproof: true,
  },
  excavator: {
    name: "大型掘削機",
    text: "中ボス。地中にもぐって砲台の前をすり抜け、掘削車を連れてくる",
    hp: 760,
    speed: 0.45,
    gold: 65,
    damage: 7,
    armor: 0.25,
    boss: "elite",
    size: 0.56,
    burrow: { every: 5, time: 2 },
    summon: { every: 9, kind: "mole", count: 1 },
  },
  commander: {
    name: "指揮戦車",
    text: "中ボス。まわりの仲間を速くし、近くの砲台を止める",
    hp: 880,
    speed: 0.42,
    gold: 75,
    damage: 8,
    armor: 0.4,
    boss: "elite",
    size: 0.56,
    haste: { radius: 2.4, rate: 0.35 },
    jam: { every: 7, radius: 1.8, time: 2 },
  },
  fortress: {
    name: "六脚要塞",
    text: "章のボス。歩きながら仲間を呼び続ける、巨大な機体",
    hp: 2600,
    speed: 0.36,
    gold: 150,
    damage: 15,
    armor: 0.15,
    boss: "boss",
    size: 0.68,
    summon: { every: 5, kind: "rover", count: 2 },
  },
  airship: {
    name: "装甲飛行艦",
    text: "章のボス。空からまっすぐ基地へ向かい、ドローンの群れを放つ",
    hp: 2900,
    speed: 0.23,
    gold: 180,
    damage: 15,
    armor: 0.2,
    flying: true,
    boss: "boss",
    size: 0.8,
    summon: { every: 6, kind: "drone", count: 3 },
  },
  crucible: {
    name: "熔鉄巨兵",
    text: "章のボス。近くの砲台を熱で止め、弱ると速くなる",
    hp: 3600,
    speed: 0.32,
    gold: 200,
    damage: 15,
    armor: 0.35,
    boss: "boss",
    size: 0.75,
    jam: { every: 6, radius: 2, time: 2.2 },
    rage: { below: 0.4, speed: 1.6 },
  },
  overlord: {
    name: "統率機オーバーロード",
    text: "最後のボス。バリアを張り直し、砲台を止め、迷彩機を呼ぶ",
    hp: 4600,
    speed: 0.3,
    gold: 300,
    damage: 20,
    armor: 0.3,
    boss: "boss",
    size: 0.85,
    shield: { hits: 40, every: 12 },
    jam: { every: 8, radius: 2, time: 2 },
    summon: { every: 7, kind: "phantom", count: 2 },
  },
};
