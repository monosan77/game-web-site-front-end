"use client";

import dynamic from "next/dynamic";
import type { GameDefinition } from "@/app/play/[slug]/_games/types";

// コンテンツの slug ごとのゲーム本体。盤面の初期配置が乱数で決まりサーバーとクライアントで一致しないため、
// SSR せずクライアントでだけ描画する（ゲームごとにコードも分割される）
const GAMES: Record<string, GameDefinition> = {
  "2048": {
    component: dynamic(() => import("@/app/play/[slug]/_games/game2048/Game2048").then((mod) => mod.Game2048), {
      ssr: false,
    }),
    pausable: false,
    size: "compact",
    sound: true,
    controls: {
      pointer: "矢印キー / WASD で移動",
      touch: "スワイプで移動",
    },
  },
  snake: {
    component: dynamic(() => import("@/app/play/[slug]/_games/snake/SnakeGame").then((mod) => mod.SnakeGame), {
      ssr: false,
    }),
    pausable: true,
    sound: true,
    size: "wide",
    controls: {
      pointer: "矢印キー / WASD で操作 ・ スペースで一時停止",
      touch: "スワイプで操作",
    },
  },
  breakout: {
    component: dynamic(() => import("@/app/play/[slug]/_games/breakout/BreakoutGame").then((mod) => mod.BreakoutGame), {
      ssr: false,
    }),
    pausable: true,
    sound: true,
    size: "wide",
    controls: {
      pointer: "マウス / ← → で操作 ・ クリック / ↑ で発射 ・ スペースで一時停止",
      touch: "ドラッグで操作 ・ タップで発射",
    },
  },
  "jewel-match": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/jewelMatch/JewelMatchGame").then((mod) => mod.JewelMatchGame),
      {
        ssr: false,
      },
    ),
    pausable: true,
    size: "wide",
    sound: true,
    controls: {
      pointer: "クリックで選んで隣をクリック（ドラッグでも可）で入れ替え ・ スペースで一時停止",
      touch: "スワイプで入れ替え（タップで選んで隣をタップでも可）",
    },
  },
  minesweeper: {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/minesweeper/MinesweeperGame").then((mod) => mod.MinesweeperGame),
      {
        ssr: false,
      },
    ),
    pausable: true,
    sound: true,
    size: "wide",
    controls: {
      pointer: "クリックで開ける ・ 右クリックで旗 ・ 数字をクリックでまとめて開ける ・ スペースで一時停止",
      touch: "タップで開ける ・ 長押しで旗（右上のボタンで切り替え） ・ 数字をタップでまとめて開ける",
    },
  },
  "block-drop": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/blockDrop/BlockDropGame").then((mod) => mod.BlockDropGame),
      {
        ssr: false,
      },
    ),
    pausable: true,
    // スペースはハードドロップに使う
    pauseKeys: { keys: ["p", "P", "Escape"], label: "P キー" },
    size: "wide",
    sound: true,
    controls: {
      pointer:
        "← → で移動 ・ ↑ / X で右回転 ・ Z で左回転 ・ ↓ で速く落とす ・ スペースで一気に落とす ・ C でホールド ・ P で一時停止",
      touch: "下のボタンで操作（← → ↓ は押し続けると連続で動く）",
    },
  },
  "endless-jump": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/endlessJump/EndlessJumpGame").then((mod) => mod.EndlessJumpGame),
      {
        ssr: false,
      },
    ),
    pausable: true,
    // スペースはジャンプに使う
    pauseKeys: { keys: ["p", "P", "Escape"], label: "P キー" },
    size: "wide",
    sound: true,
    controls: {
      pointer: "スペース / ↑ / クリックでジャンプ（長く押すと高く跳ぶ・空中でもう1回跳べる） ・ P で一時停止",
      touch: "タップでジャンプ（長く押すと高く跳ぶ・空中でもう1回跳べる）",
    },
  },
  "block-puzzle": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/blockPuzzle/BlockPuzzleGame").then((mod) => mod.BlockPuzzleGame),
      {
        ssr: false,
      },
    ),
    pausable: false,
    size: "compact",
    sound: true,
    controls: {
      pointer: "下のピースをドラッグして盤面に置く",
      touch: "下のピースを指でドラッグして置く（ピースは指の少し上に表示）",
    },
  },
  "one-stroke": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/oneStroke/OneStrokeGame").then((mod) => mod.OneStrokeGame),
      {
        ssr: false,
      },
    ),
    pausable: true,
    size: "compact",
    sound: true,
    controls: {
      pointer:
        "ドラッグでなぞる（矢印キーでも進める・戻る） ・ 線の途中をクリックでそこから引き直し ・ スペースで一時停止",
      touch: "指でなぞる ・ 来た道を戻ると線が消える ・ 線の途中をタップでそこから引き直し",
    },
  },
  "star-shooter": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/starShooter/StarShooterGame").then((mod) => mod.StarShooterGame),
      {
        ssr: false,
      },
    ),
    pausable: true,
    size: "wide",
    sound: true,
    controls: {
      pointer: "マウス / 矢印キー / WASD で移動（弾は自動で撃つ） ・ スペースで一時停止",
      touch: "画面のどこかをなぞって移動（指が動いた分だけ動く・弾は自動で撃つ）",
    },
  },
  solitaire: {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/solitaire/SolitaireGame").then((mod) => mod.SolitaireGame),
      {
        ssr: false,
      },
    ),
    pausable: true,
    size: "wide",
    sound: true,
    controls: {
      pointer: "ドラッグで動かす ・ クリックで置ける場所へ自動で動かす ・ 山札をクリックでめくる ・ スペースで一時停止",
      touch: "ドラッグで動かす ・ タップで置ける場所へ自動で動かす ・ 山札をタップでめくる",
    },
  },
  reversi: {
    component: dynamic(() => import("@/app/play/[slug]/_games/reversi/ReversiGame").then((mod) => mod.ReversiGame), {
      ssr: false,
    }),
    // 順番に打つゲームで、時間の制限がない
    pausable: false,
    size: "compact",
    sound: true,
    controls: {
      pointer: "置きたいマスをクリック（点のあるマスに置ける）",
      touch: "置きたいマスをタップ（点のあるマスに置ける）",
    },
  },
  "air-hockey": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/airHockey/AirHockeyGame").then((mod) => mod.AirHockeyGame),
      {
        ssr: false,
      },
    ),
    pausable: true,
    size: "compact",
    sound: true,
    controls: {
      pointer: "マウスでマレットを動かす（矢印キー / WASD でも動かせる） ・ スペースで一時停止",
      touch: "指でなぞってマレットを動かす（マレットは指の少し上に出る）",
    },
  },
  "number-place": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/numberPlace/NumberPlaceGame").then((mod) => mod.NumberPlaceGame),
      {
        ssr: false,
      },
    ),
    // クリアタイムを競うので、止めている間は盤面を隠す
    pausable: true,
    size: "compact",
    sound: true,
    controls: {
      pointer: "マスをクリックして数字キーで入れる ・ 矢印キーで移動 ・ Del で消す ・ M でメモ ・ スペースで一時停止",
      touch: "マスをタップして、下の数字ボタンで入れる",
    },
  },
  "marutto-merge": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/maruttoMerge/MaruttoMergeGame").then((mod) => mod.MaruttoMergeGame),
      {
        ssr: false,
      },
    ),
    pausable: true,
    // スペースは落とすのに使う
    pauseKeys: { keys: ["p", "P", "Escape"], label: "P キー" },
    size: "compact",
    sound: true,
    controls: {
      pointer: "マウスで位置を決めてクリックで落とす（← → で動かしてスペースでも落とせる） ・ P で一時停止",
      touch: "指でなぞって位置を決め、指を離すと落ちる",
    },
  },
  pinball: {
    component: dynamic(() => import("@/app/play/[slug]/_games/pinball/PinballGame").then((mod) => mod.PinballGame), {
      ssr: false,
    }),
    pausable: true,
    // スペースは打ち出しに使う
    pauseKeys: { keys: ["p", "P", "Escape"], label: "P キー" },
    size: "compact",
    sound: true,
    controls: {
      pointer: "← / Z で左、→ / ／ で右のフリッパー ・ スペース / ↓ を押して離すと打ち出す ・ P で一時停止",
      touch: "画面の左半分で左、右半分で右のフリッパー ・ 押して離すと打ち出す",
    },
  },
  billiards: {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/billiards/BilliardsGame").then((mod) => mod.BilliardsGame),
      {
        ssr: false,
      },
    ),
    pausable: true,
    // スペースは強さをためるのに使う
    pauseKeys: { keys: ["p", "P", "Escape"], label: "P キー" },
    // 横長の画面では台を横向きにして、幅いっぱいまで広げる
    size: "full",
    sound: true,
    controls: {
      pointer:
        "台をクリック・なぞって狙う ・ ← → で回す（Shift で細かく） ・ 下のバーを押して右へ引き離すか、スペースを押して離すと打つ ・ P で一時停止",
      touch: "台を押してなぞって狙う ・ 両端のボタンで細かく回す ・ 下のバーを押して右へ引き、離すと打つ",
    },
  },
  "mini-golf": {
    component: dynamic(() => import("@/app/play/[slug]/_games/miniGolf/MiniGolfGame").then((mod) => mod.MiniGolfGame), {
      ssr: false,
    }),
    // 打って待つゲームなので、一時停止はしない
    pausable: false,
    size: "compact",
    sound: true,
    controls: {
      pointer: "台のどこかを押したまま引っぱり、離すと逆の向きに打つ（長く引くほど強い）",
      touch: "台のどこかを押したまま引っぱり、離すと逆の向きに打つ（長く引くほど強い）",
    },
  },
  "bubble-shooter": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/bubbleShooter/BubbleShooterGame").then((mod) => mod.BubbleShooterGame),
      {
        ssr: false,
      },
    ),
    pausable: true,
    // スペースは撃つのに使う
    pauseKeys: { keys: ["p", "P", "Escape"], label: "P キー" },
    size: "compact",
    sound: true,
    controls: {
      pointer:
        "マウスで狙ってクリックで撃つ（← → で向きを変えてスペースでも撃てる） ・ 左下の玉をクリック / ↓ で入れ替え ・ P で一時停止",
      touch: "指でなぞって狙い、離すと撃つ（発射台より下で離すとやめる） ・ 左下の玉をタップで入れ替え",
    },
  },
  "road-crossing": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/roadCrossing/RoadCrossingGame").then((mod) => mod.RoadCrossingGame),
      {
        ssr: false,
      },
    ),
    pausable: true,
    size: "compact",
    sound: true,
    controls: {
      pointer: "↑ / W で前へ ・ ← → ↓（A D S）で左右・後ろへ ・ クリックでも前へ ・ スペースで一時停止",
      touch: "タップで前へ ・ スワイプで左右・後ろへ",
    },
  },
  gomoku: {
    component: dynamic(() => import("@/app/play/[slug]/_games/gomoku/GomokuGame").then((mod) => mod.GomokuGame), {
      ssr: false,
    }),
    // 順番に打つゲームで、時間の制限がない
    pausable: false,
    size: "compact",
    sound: true,
    controls: {
      pointer: "置きたい交点をクリック",
      touch: "置きたい交点をタップすると仮に置き、もう一度タップで決定",
    },
  },
  "color-mole": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/colorMole/ColorMoleGame").then((mod) => mod.ColorMoleGame),
      {
        ssr: false,
      },
    ),
    // 時間で進むゲーム。A / S / D は色の切りかえに使うので、一時停止はスペース / P のまま
    pausable: true,
    size: "compact",
    sound: true,
    controls: {
      pointer: "A / S / D（1 / 2 / 3）でハンマーの色を変え、同じ色のもぐらをクリック ・ スペースで一時停止",
      touch: "下のボタンでハンマーの色を変え、同じ色のもぐらをタップ",
    },
  },
  "tower-stack": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/towerStack/TowerStackGame").then((mod) => mod.TowerStackGame),
      {
        ssr: false,
      },
    ),
    pausable: true,
    // スペースは落とすのに使う
    pauseKeys: { keys: ["p", "P", "Escape"], label: "P キー" },
    size: "compact",
    sound: true,
    controls: {
      pointer: "クリック・スペース・Enter・↓ でブロックを落とす ・ P / Esc で一時停止",
      touch: "画面をタップしてブロックを落とす",
    },
  },
  "color-sort": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/colorSort/ColorSortGame").then((mod) => mod.ColorSortGame),
      {
        ssr: false,
      },
    ),
    // 残り時間で終わるゲーム
    pausable: true,
    size: "compact",
    sound: true,
    controls: {
      pointer:
        "注ぐビン → 注がれるビンの順にクリック ・ 1〜9 / 0 キーでビンを選ぶ ・ Z で1手もどす ・ スペースで一時停止",
      touch: "注ぐビン → 注がれるビンの順にタップ",
    },
  },
  nikakudori: {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/nikakudori/NikakudoriGame").then((mod) => mod.NikakudoriGame),
      {
        ssr: false,
      },
    ),
    // タイムで競うゲーム
    pausable: true,
    size: "full",
    sound: true,
    controls: {
      pointer: "同じ絵柄の2枚を順にクリック ・ H でヒント ・ Esc で選択を外す ・ スペースで一時停止",
      touch: "同じ絵柄の2枚を順にタップ",
    },
  },
  "make-ten": {
    component: dynamic(() => import("@/app/play/[slug]/_games/makeTen/MakeTenGame").then((mod) => mod.MakeTenGame), {
      ssr: false,
    }),
    // 制限時間のあるゲーム。一時停止中は数字を伏せる
    pausable: true,
    size: "full",
    sound: true,
    controls: {
      pointer: "数字をドラッグで四角く囲み、合計が10なら離すと消える ・ スペースで一時停止",
      touch: "数字を指でなぞって四角く囲み、合計が10なら離すと消える",
    },
  },
  "spatto-giri": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/spattoGiri/SpattoGiriGame").then((mod) => mod.SpattoGiriGame),
      {
        ssr: false,
      },
    ),
    pausable: true,
    size: "compact",
    sound: true,
    controls: {
      pointer: "ドラッグでサッとなぞって野菜を切る（爆弾は切らない） ・ スペースで一時停止",
      touch: "指でサッとなぞって野菜を切る（爆弾は切らない）",
    },
  },
  "drop-combo": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/dropCombo/DropComboGame").then((mod) => mod.DropComboGame),
      {
        ssr: false,
      },
    ),
    // 90秒の時間制限があるので一時停止できる（一時停止すると、つかんでいるドロップを離す）
    pausable: true,
    size: "compact",
    sound: true,
    controls: {
      pointer:
        "ドロップをドラッグで動かし、通ったドロップと入れ替える（ななめも動く） ・ 同じ色を縦横に3つ以上並べると消える ・ スペースで一時停止",
      touch:
        "ドロップを指でつかんで動かし、通ったドロップと入れ替える（ななめも動く） ・ 同じ色を縦横に3つ以上並べると消える",
    },
  },
  "pipe-connect": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/pipeConnect/PipeConnectGame").then((mod) => mod.PipeConnectGame),
      {
        ssr: false,
      },
    ),
    // 水が時間で流れるので一時停止できる
    pausable: true,
    size: "compact",
    sound: true,
    controls: {
      pointer: "管をクリックすると右に回る ・ 水が入口から出口まで通るようにつなぐ ・ スペースで一時停止",
      touch: "管をタップすると右に回る ・ 水が入口から出口まで通るようにつなぐ",
    },
  },
  "manekko-rhythm": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/manekkoRhythm/ManekkoRhythmGame").then((mod) => mod.ManekkoRhythmGame),
      {
        ssr: false,
      },
    ),
    // 曲に合わせて進むので一時停止できる（音の時計ごと止める）
    pausable: true,
    size: "compact",
    sound: true,
    controls: {
      pointer:
        "せんせいのリズムを聞いて、次の小節で同じようにたたく ・ F キーでドン、J キーでカッ（パッドのクリックでも） ・ スペースで一時停止",
      touch: "せんせいのリズムを聞いて、次の小節で同じようにパッドをたたく",
    },
  },
  "mawaru-rhythm": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/mawaruRhythm/MawaruRhythmGame").then((mod) => mod.MawaruRhythmGame),
      {
        ssr: false,
      },
    ),
    // 曲に合わせて進むので一時停止できる（音の時計ごと止める）
    pausable: true,
    size: "compact",
    sound: true,
    controls: {
      pointer:
        "針が印に重なったらたたく ・ 内側の輪は F キーでドン、外側の輪は J キーでカッ（パッドのクリックでも） ・ スペースで一時停止",
      touch: "針が印に重なったらパッドをたたく ・ 内側の輪はドン、外側の輪はカッ",
    },
  },
  "sodatsu-band": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/sodatsuBand/SodatsuBandGame").then((mod) => mod.SodatsuBandGame),
      {
        ssr: false,
      },
    ),
    // 曲に合わせて進むので一時停止できる（音の時計ごと止める）
    pausable: true,
    size: "compact",
    sound: true,
    controls: {
      pointer:
        "落ちてくる音が線に重なったらたたく ・ F キーで低、J キーで中、K キーで高（パッドのクリックでも） ・ スペースで一時停止",
      touch: "落ちてくる音が線に重なったら、低・中・高のパッドをたたく",
    },
  },
  "oryouri-rhythm": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/oryouriRhythm/OryouriRhythmGame").then((mod) => mod.OryouriRhythmGame),
      {
        ssr: false,
      },
    ),
    // 曲に合わせて進むので一時停止できる（音の時計ごと止める）
    pausable: true,
    size: "compact",
    sound: true,
    controls: {
      pointer:
        "右から流れてくる音が左の丸に重なったら押す ・ 長い帯は押したまま、帯の終わりで離す ・ しま模様の帯はたくさん押す ・ F キーか J キーで押す（ボタンのクリックでも） ・ スペースで一時停止",
      touch:
        "右から流れてくる音が左の丸に重なったらボタンを押す。長い帯は押したまま帯の終わりで離し、しま模様の帯はたくさん押す",
    },
  },
  "keisan-rush": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/keisanRush/KeisanRushGame").then((mod) => mod.KeisanRushGame),
      {
        ssr: false,
      },
    ),
    // 制限時間で進むので一時停止できる（止めている間は時間が減らない）
    pausable: true,
    size: "compact",
    sound: true,
    controls: {
      pointer:
        "数字キーかキーパッドで答えを打つ（桁がそろうと自動で判定） ・ Backspace で1文字消す ・ スペースで一時停止",
      touch: "キーパッドで答えを打つ（桁がそろうと自動で判定）",
    },
  },
  "outpost-defense": {
    component: dynamic(() => import("@/app/play/[slug]/_games/outpost/OutpostGame").then((mod) => mod.OutpostGame), {
      ssr: false,
    }),
    pausable: true,
    // スペースは作戦タイム（止めたまま砲台を置く）に使うので、一時停止は P キー
    pauseKeys: { keys: ["p", "P", "Escape"], label: "P キー" },
    // 戦場を画面いっぱいに広げる（ドラッグで見る場所を動かす）
    size: "screen",
    sound: true,
    music: true,
    controls: {
      pointer:
        "砲台をマップへドラッグして置く ・ マップのドラッグで移動 ・ ホイールで拡大 ・ 1〜8 で砲台を選ぶ ・ Q W E で必殺技 ・ N で次の波 ・ スペースで作戦タイム ・ P で一時停止",
      touch: "砲台をマップへドラッグして置く ・ 置いた砲台をタップして強化 ・ マップのドラッグで移動",
    },
  },
  speed: {
    component: dynamic(() => import("@/app/play/[slug]/_games/speed/SpeedGame").then((mod) => mod.SpeedGame), {
      ssr: false,
    }),
    // 相手と同時に進むので一時停止できる（止めている間は札をふせる）
    pausable: true,
    // スペースは、キーボードで手札を押すのに使う
    pauseKeys: { keys: ["p", "P", "Escape"], label: "P キー" },
    // 盤を画面いっぱいに使う（高さに収めるのはゲーム側）
    size: "full",
    sound: true,
    controls: {
      pointer: "出す手札をクリック（1〜4 キーでも出せる） ・ P キーで一時停止",
      touch: "出す手札をタップ",
    },
  },
  "odd-one-out": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/oddOneOut/OddOneOutGame").then((mod) => mod.OddOneOutGame),
      {
        ssr: false,
      },
    ),
    // 制限時間で進むので一時停止できる（止めている間はマスの中を隠す）
    pausable: true,
    // スペースは、キーボードでマスを押すのに使う
    pauseKeys: { keys: ["p", "P", "Escape"], label: "P キー" },
    size: "compact",
    sound: true,
    controls: {
      pointer: "1つだけ違うマスをクリック ・ P キーで一時停止",
      touch: "1つだけ違うマスをタップ",
    },
  },
  "oboete-touch": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/oboeteTouch/OboeteTouchGame").then((mod) => mod.OboeteTouchGame),
      {
        ssr: false,
      },
    ),
    // 答えるときに時間の制限がないので一時停止はいらない（一時停止の画面は透けるので、光っている間に止めると覚え放題になる）
    pausable: false,
    size: "compact",
    sound: true,
    controls: {
      pointer: "光ったマスを覚えて、消えたらクリック（順番は自由）",
      touch: "光ったマスを覚えて、消えたらタップ（順番は自由）",
    },
  },
  "kotoba-sagashi": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/kotobaSagashi/KotobaSagashiGame").then((mod) => mod.KotobaSagashiGame),
      {
        ssr: false,
      },
    ),
    // 持ち時間で進むので一時停止できる（止めている間は時間が減らず、文字も隠す）
    pausable: true,
    size: "compact",
    sound: true,
    controls: {
      pointer: "言葉の最初の文字から最後の文字まで、マウスでなぞる（逆からでもよい） ・ スペースで一時停止",
      touch: "言葉の最初の文字から最後の文字まで、指でなぞる（逆からでもよい）",
    },
  },
  "slide-puzzle": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/slidePuzzle/SlidePuzzleGame").then((mod) => mod.SlidePuzzleGame),
      {
        ssr: false,
      },
    ),
    // 時計があるので一時停止できる（止めている間は盤を隠す）
    pausable: true,
    size: "compact",
    sound: true,
    controls: {
      pointer: "パネルをクリック（同じ列・行ならまとめてすべる）・矢印キーでも動かせる",
      touch: "パネルをタップ（同じ列・行ならまとめてすべる）",
    },
  },
  "hasami-shogi": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/hasamiShogi/HasamiShogiGame").then((mod) => mod.HasamiShogiGame),
      {
        ssr: false,
      },
    ),
    // 時間制限のない交互の対戦なので、一時停止はいらない
    pausable: false,
    size: "compact",
    sound: true,
    controls: {
      pointer: "動かす駒をクリック → 動かしたいマスをクリック",
      touch: "動かす駒をタップ → 動かしたいマスをタップ",
    },
  },
  "tsuri-zanmai": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/tsuriZanmai/TsuriZanmaiGame").then((mod) => mod.TsuriZanmaiGame),
      {
        ssr: false,
      },
    ),
    // 制限時間で進むので一時停止できる。スペースは合わせる・巻くに使うので、一時停止は P キー
    pausable: true,
    pauseKeys: { keys: ["p", "P", "Escape"], label: "P キー" },
    size: "compact",
    sound: true,
    controls: {
      pointer: "うきが沈んだらスペースキーか画面を押して合わせる ・ 押している間だけ巻く ・ P キーで一時停止",
      touch: "うきが沈んだら画面を押して合わせる ・ 押している間だけ巻く",
    },
  },
  "picture-logic": {
    component: dynamic(
      () => import("@/app/play/[slug]/_games/pictureLogic/PictureLogicGame").then((mod) => mod.PictureLogicGame),
      {
        ssr: false,
      },
    ),
    // タイムで点が決まるので一時停止できる（止めている間は盤と数字を隠す）。スペースは塗るのに使う
    pausable: true,
    pauseKeys: { keys: ["p", "P", "Escape"], label: "P キー" },
    size: "compact",
    sound: true,
    controls: {
      pointer:
        "クリック・ドラッグで塗る ・ 右クリックで× ・ 矢印キーで動いてスペースで塗る / X で× ・ P キーで一時停止",
      touch: "マスをタップ・なぞって塗る ・ 下のボタンで「塗る」と「× 印を付ける」を切り替え",
    },
  },
};

export function findGame(slug: string): GameDefinition | undefined {
  return GAMES[slug];
}

// 本体のあるゲームの slug（E2E で、下書きも含めてすべてのゲームを開くのに使う）
export const GAME_SLUGS = Object.keys(GAMES);
