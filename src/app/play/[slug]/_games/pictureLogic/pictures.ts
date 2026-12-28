// イラストロジックの絵。1文字が1マスで、「.」は塗らないマス、英字は塗るマス（文字は完成したときの色。constants.ts の PALETTE）。
// 足すときの決まり: 論理だけで解ける（行・列を1本ずつ見るだけで全部決まる）こと。scripts/check-picture-logic.mjs で確かめる
export type Picture = {
  name: string;
  rows: string[];
  // 左右を反対にすると変に見える絵（音符など）は false
  flip?: false;
};

const p = (name: string, rows: string, flip?: false): Picture => ({ name, rows: rows.trim().split(/\s+/), flip });

const SMALL: Picture[] = [
  p("ハート", ".r.r. rrrrr rrrrr .rrr. ..r.."),
  p("きのこ", ".rrr. rrrrr rrrrr ..t.. ..t.."),
  p("さかな", ".oo.o okooo oooo. ooooo .oo.o"),
  p("いえ", "..r.. .rrr. rrrrr .tnt. .tnt."),
  p("き", "..g.. .ggg. ggggg ..n.. ..n.."),
  p("かさ", ".ppp. ppppp ..n.. n.n.. nnn.."),
  p("かぎ", ".yyy. .y.y. .yyy. ..y.. ..yy."),
  p("マグカップ", "bbb.. bbbbb bbb.b bbbbb bbb.."),
  p("ほし", "..y.. yyyyy .yyy. .yyy. yy.yy"),
  p("ふね", "..n.. ..rr. ..n.. bbbbb .bbb."),
  p("チューリップ", "r.r.r rrrrr .rrr. ..g.. .ggg."),
  p("ねこ", "n...n nnnnn n.n.n nnnnn .nnn."),
  p("ひよこ", ".yy.. oky.y yyyyy .yyy. ..o.."),
  p("おんぷ", "..kk. ..k.k ..k.. kkk.. kkk..", false),
  p("ロケット", "..r.. .eee. .ebe. eeeee r.o.r"),
  p("どんぐり", "..n.. nnnnn ttttt .ttt. ..t.."),
  p("くるま", ".rrr. rsrsr rrrrr rrrrr .k.k."),
  p("かに", "r...r r.r.r rrrrr .rrr. r...r"),
  p("ちょうちょ", "vv.vv vvkvv .vkv. vvkvv vv.vv"),
  p("きりん", "yy... oy... .y... .yoyy .y..y"),
  p("くつ", "rr... rr... rrrr. rrrrr eeeee"),
  p("ぼうし", ".bbb. .bbb. .yyy. bbbbb ....."),
];

const MEDIUM: Picture[] = [
  p("りんご", "....n... ...ng... .rr.rrr. rrrrrrrr rwrrrrrr rrrrrrrr .rrrrrr. ..rr.rr."),
  p("ねこ", "o......o oo....oo oooooooo o.oooo.o oookkooo oooooooo .oooooo. ..oooo.."),
  p("うさぎ", ".pp..pp. .pp..pp. .pp..pp. .pppppp. pppppppp p.pppp.p pppkkppp .pppppp."),
  p("さかな", "...bb... .bbbb..b bbbbbbbb b.bbbbb. bbbbbbbb .bbbb..b ...bb... g......."),
  p("かさ", "...pp... .pppppp. pppppppp pp.pp.pp ...nn... ...nn... n..nn... nnnnn..."),
  p("くるま", "..rrrr.. .r..r.r. .r..r..r rrrrrrrr rrrrrrrr yrrrrrrr .kk..kk. .kk..kk."),
  p("いえ", "...rr.n. ..rrrrn. .rrrrrr. rrrrrrrr .tttttt. .t.ttnt. .t.ttnt. .ttttnt."),
  p("かめ", "..ddd... .dgdgd.. dgdddgd. ddgdgdgg dddddddk gggggggg .gg..gg. .gg..gg."),
  p("ゆきだるま", "..rrrr.. .rrrrrr. ..keek.. ..eooe.. .eeeeee. eeekkeee eeekkeee .eeeeee."),
  p("ひよこ", "...yyy.. ..yyyyy. ..y.yyoo ..yyyyo. y.yyyy.. yyyyyyy. yyyyyyy. .yyyyy.."),
  p("きのこ", "..rrrr.. .r..rrr. rr..rrrr rrrrr..r rrrrr..r ..tttt.. ..tttt.. ..tttt.."),

  p("コーヒー", "..e..e.. ...e..e. bbbbbb.. bbbbbbbb bbbbbb.b bbbbbbbb .bbbb... eeeeeee."),
  p("にんじん", "..g.g.g. ...ggg.. ..oooo.. ..oooo.. ..oooo.. ...oo... ...oo... ...o...."),
  p("さくらんぼ", "....gggg ...nnggg ..nn.n.. .n...n.. rrr.rrr. rwrrrwrr rrrrrrrr .rr..rr."),
  p("くじら", "..s.s... ...s.... .bbbb..b bbbbbb.b b.bbbbbb bbbbbbbb eeeeeeb. .eeeee.."),
  p("ヨット", "...n.... ...nr... ..enrr.. .eenrrr. eeenrrrr ...n.... bbbbbbbb .bbbbbb."),
  p("かぎ", ".yyyy... yyyyyy.. yy..yy.. yyyyyy.. .yyyy... ..yy.... ..yyyy.. ..yyy..."),
  p("ペンギン", "..kkkk.. .kkkkkk. .k.kk.k. .kwoowk. kkwwwwkk kkwwwwkk .kwwwwk. .oo..oo."),
  p("プレゼント", ".rr..rr. r..rr..r .rrrrrr. yyyrryyy yyyrryyy .y.rr.y. .yyrryy. .yyrryy."),
  p("サボテン", "...gg... ...gg..g g..gg..g g..ggggg ggggg... ...gg... .tttttt. ..tttt.."),
  p("つき", "..yyy... .yyy...o yyy...oo yyy....o yyy..... yyyy...y .yyyyyyy ..yyyyy."),
];

const LARGE: Picture[] = [
  p(
    "いぬ",
    "..nn...... .nnnn....n n.nnn....n knnnnn..nn .nnnnnnnn. ..nnnnnnn. ..nnnnnnn. ..nnn.nnn. ..nn...nn. ..nn...nn.",
  ),
  p(
    "ねこ",
    "o..o...... oooo...... okok...oo. oooo....oo .oooo....o .oooooo..o .ooooooo.o .ooooooooo .oo.ooooo. .oo.oooo..",
  ),
  p(
    "ぞう",
    "..eeeee... .eeeeeeee. ee.eeeeeee eeeeeeeeee e.eeeeeeee e..eeeeeee e..eeeeeee ee.eee.eee ...eee.eee ...ee...ee",
  ),
  p(
    "きりん",
    "..n....... .yyyo..... y.yy...... yyyoo..... ..yyy..... ...yy....n ...yoyyyoy ...yyyoyy. ...yy..yy. ...nn..nn.",
  ),
  p(
    "めざましどけい",
    ".yy....yy. yy.rrrr.yy ..r....r.. .r..k...r. .r..k...r. .r..kkk.r. .r......r. ..r....r.. ..rrrrrr.. .rr....rr.",
  ),
  p(
    "カメラ",
    "...eeee... .kkeeeekk. kkkkkkkkkk kkk....kkk kk..ss..kk kk.ssss.kk kk..ss..kk kkk....kkk kkkkkkkkkk .kkkkkkkk.",
  ),
  p(
    "ヘリコプター",
    "kkkkkkkkk. ....k..... ..rrrrr..r .ssrrrrr.r sssrrrrrrr rrrrrrrrrr .rrrrrr... ..rrrr.... ..k..k.... kkkkkkkk..",
  ),
  p(
    "でんしゃ",
    "...kkkk... .gggggggg. gggyyyyggg g...gg...g g...gg...g gggggggggg gyyggggyyg gggggggggg .ee....ee. eeeeeeeeee",
  ),
  p(
    "おしろ",
    ".r......r. rrr....rrr rrr.rr.rrr eee.ee.eee eeeeeeeeee e.eeeeee.e eeeenneeee eeennnneee eeennnneee eeennnneee",
  ),
  p(
    "パイナップル",
    ".g..gg.... ..gggggg.. .gggggg... ..yoyoyo.. .yoyoyoyo. .oy.yoy.y. .yoyoyoyo. .oyoy.yoy. .yoyoyoyo. ..yoyoyo..",
  ),
  p(
    "ぶどう",
    ".....nn... .gggnn.... vvvvvvv... vv.vvvvv.. vvvvvv.vv. .vv.vvvvv. .vvvvv.vv. ..vvvvvv.. ...vvvv... ....vv....",
  ),
  p(
    "ふくろう",
    "n........n nnnnnnnnnn n...nn...n n.k.nn.k.n n...oo...n nnnnoonnnn nnttttttnn nnttttttnn .nnttttnn. ..oo..oo..",
  ),
  p(
    "きょうりゅう",
    ".....gggg. .....g.ggg .....ggggg .....ggg.. g...gggg.. gg.gggggg. ggggggg.g. .ggggggg.. ..ggggg... ...gg.gg..",
  ),
  p(
    "ソフトクリーム",
    "....pp.... ...pppp... ..ppppp... ..pppppp.. .pppppppp. .oooooooo. ..tototo.. ..ototot.. ...toto... ....ot....",
  ),
  p(
    "ケーキ",
    "....r..... ...rrr.... .pppppppp. pppppppppp tttttttttt rr.rr.rr.r tttttttttt pppppppppp .eeeeeeee. ...eeee...",
  ),
  p(
    "ギター",
    ".......kk. .......nnk ......nn.. .....nn... .ooonn.... oooonoo... ooookoo... oooooo.... .oooooo... ..oooo....",
  ),
  p(
    "ロボット",
    "....rr.... ..eeeeee.. ..e.ee.e.. ..eeeeee.. ....kk.... bbbbbbbbbb b.bbyybb.b e.bbbbbb.e ..bb..bb.. .kkk..kkk.",
  ),
  p(
    "トラック",
    "eeeeee.... eeeeee.... eeeeeebbb. eeeeeeb..b eeeeeeb..b eeeeeebbbb bbbbbbbbbb bbbbbbbbbb .kkk..kkk. .kkk..kkk.",
  ),
  p(
    "たこ",
    "...rrrr... ..rrrrrr.. .rrrrrrrr. .rr.rr.rr. .rrrrrrrr. .rrr..rrr. rrrrrrrrrr rr.rrrr.rr r..r..r..r r.rr..rr.r",
  ),
  p(
    "ひまわり",
    "..yy.yy... .yyyyyyy.. yyynnnyyy. .ynnnnny.. yyynnnyyy. .yyyyyyy.. ..yygyy... ....g..gg. .gg.g.ggg. ..ggggg...",
  ),
  p(
    "ちょうちょ",
    "...k..k... vvv.kk.vvv vvvvkkvvvv vyyvkkvyyv vyyvkkvyyv .vvvkkvvv. ..vvkkvv.. .vvvkkvvv. .vyv..vyv. .vv....vv.",
  ),
  p(
    "おばけ",
    "...vvvv... ..vvvvvv.. .vvvvvvvv. .v..vv..v. .v..vv..v. vvvvvvvvvv vvvv..vvvv .vvvvvvvv. .vvvvvvvv. .vv.vv.vv.",
  ),
];

// 盤の大きさ（1辺のマス数）→ 絵
export const PICTURES: Record<number, Picture[]> = { 5: SMALL, 8: MEDIUM, 10: LARGE };
