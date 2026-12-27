// 入口のページに出す文言

export const ABYSS_TITLE = "深淵の墓標";

// 検索結果に出すタイトル・説明（画面の見出しと説明は、上と下の ABYSS_TITLE・ABYSS_DESCRIPTION）
export const ABYSS_SEO_TITLE = "深淵の墓標｜無料で遊べるダンジョン探索ブラウザゲーム";
export const ABYSS_SEO_DESCRIPTION =
  "地下50階のダンジョンへ潜る、ドット絵のアクションRPG。無料・登録なしで、PC のブラウザですぐ遊べます。武器と金を拾って持ち帰るか、さらに潜るか。倒れた場所には墓標が残り、ほかの誰かの探索を助けます。";

export const ABYSS_DESCRIPTION =
  "地下50階のダンジョンへ潜る、ドット絵のアクション。あと1階潜るか、帰還の輪で持ち帰るか。倒れた場所には墓標が残り、ほかの誰かの探索を助ける。";

// どんなゲームか（面白さの柱）。accent は見出しの横の印の色
export const ABYSS_PILLARS = [
  {
    title: "地下へ潜る",
    body: "階を降りるほど、拾える金と武器が良くなり、敵も強くなる。10階ごとにエリアが変わり、ボスが待つ。",
    accent: "bg-[#3b5bdb]",
  },
  {
    title: "持ち帰るか、潜るか",
    body: "各階の帰還の輪から地上へ帰れば、拾った物は自分の物。欲張って倒れたら、その回の宝は失う。",
    accent: "bg-[#ffb35c]",
  },
  {
    title: "墓標が残る",
    body: "倒れた場所には墓標が立つ。ほかの人の墓標の一言と遺品が、あなたの探索を助ける。",
    accent: "bg-[#8ec5ff]",
  },
] as const;

// 操作のキー（PC）。ゲーム本体の操作と合わせる
export const ABYSS_KEYS = [
  { label: "移動", keys: "WASD / 矢印" },
  { label: "攻撃", keys: "J / Space / クリック" },
  { label: "回避（短い突進）", keys: "Shift / K" },
  { label: "調べる・階段・帰還", keys: "E" },
  { label: "持ち物", keys: "I / Tab" },
  { label: "回復薬", keys: "Q" },
  { label: "道具（地図の巻物・たいまつ・帰還の札）", keys: "1 / 2 / 3" },
  { label: "地図", keys: "M" },
  { label: "一時停止・設定", keys: "Esc" },
] as const;

// 墓標に残す一言の例（定型文を3つ組み合わせる）
export const ABYSS_EPITAPH_EXAMPLE = "この先　骸骨　逃げろ";
