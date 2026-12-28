// 文字の問題。[似た文字の組]。どちらがなかまはずれになるかは、毎回ランダムに決める。
// 書体によってほとんど同じ形になる組（柿と杮、ばとぱ、大文字の O と数字の 0 など）は入れない
type Tiers = Record<1 | 2 | 3, string>;

// 空白区切りで、1組2つを「/」でつなぐ
const KANJI: Tiers = {
  1: "山/川 花/鳥 赤/青 春/秋 東/西 空/海 雨/雪 男/女 朝/夜 金/銀 上/下 夏/冬 父/母 北/南",
  2: "犬/太 犬/大 日/目 木/本 休/体 鳥/島 石/右 白/百 水/氷 手/毛 貝/見 人/入 牛/午 矢/失 森/林 天/夫 田/由 名/各 待/持 雪/雲 海/梅 右/左 空/室 車/東 池/地 米/来 字/学 刀/力",
  3: "土/士 未/末 王/玉 問/間 鳥/烏 荻/萩 緑/縁 網/綱 徴/微 遣/遺 瓜/爪 壁/璧 栽/裁 鳴/嗚 熊/態 孤/弧 感/惑 析/折 哀/衰 宣/宜 氷/永 因/困 間/聞 暮/墓 侍/待 輪/輸 巨/臣 千/干 斤/斥",
};
const KANA: Tiers = {
  1: "あ/ん の/し か/も い/ぬ と/め ア/ロ キ/ヨ ひ/ま そ/に",
  2: "ね/れ め/ぬ さ/ち は/ほ る/ろ き/さ わ/れ け/は い/り う/ら た/に シ/ツ ソ/ン ク/タ ウ/ワ コ/ユ チ/テ ナ/メ ヌ/ス マ/ア ル/レ お/あ",
  3: "ぶ/ぷ ビ/ピ バ/パ ブ/プ シ/ツ ソ/ン さ/き め/ぬ る/ろ ね/れ い/り",
};
const LETTERS: Tiers = {
  1: "A/S 1/8 X/D 4/6 K/U 7/3 T/G",
  2: "O/Q E/F b/d p/q 6/9 3/8 M/N P/R C/G 1/7 V/Y h/n i/j K/X",
  3: "8/B 5/S 2/Z 69/96 38/33 bd/db c/e W/M 86/68 EF/FE",
};

const parse = (text: string) => text.split(" ").map((pair) => pair.split("/") as [string, string]);
const parseAll = (tiers: Tiers) => ({ 1: parse(tiers[1]), 2: parse(tiers[2]), 3: parse(tiers[3]) });

export const TEXT_PAIRS = { kanji: parseAll(KANJI), kana: parseAll(KANA), letters: parseAll(LETTERS) };
