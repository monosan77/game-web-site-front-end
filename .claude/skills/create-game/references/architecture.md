# ゲーム実装のアーキテクチャ

## 目次

1. プレイ画面の構成
2. 外枠とゲームの取り決め
3. ゲームのファイル構成
4. 実装パターン（DOM 型・Canvas 型）
5. 入力
6. スタイルとアニメーション
7. ハマりどころ

## 1. プレイ画面の構成

```text
src/app/play/[slug]/
├── page.tsx                    ← Server Component。getContent(slug) で取得し、404 なら notFound()
├── _components/
│   ├── GamePlayView.tsx        ← 外枠の本体（スコア・一時停止・リザルト・スコア登録）
│   ├── PlayHeader.tsx          ← 戻る / タイトル / 一時停止 / リスタート
│   ├── ScoreBoard.tsx          ← スコアとベスト、「+N」の浮き上がり
│   ├── PauseOverlay.tsx        ← 一時停止中の表示
│   ├── GameResultDialog.tsx    ← ゲームオーバー（ログイン済み: 順位 / 未ログイン: ログイン促進）
│   └── GameUnavailable.tsx     ← registry に登録のない slug
├── _hooks/
│   ├── useBestScore.ts         ← ログイン時はサーバー、未ログイン時は localStorage
│   ├── useSubmitScore.ts       ← POST /contents/{slug}/scores
│   ├── usePause.ts             ← スペース / P キー、タブ切り替えで自動停止
│   └── useLeavePlay.ts         ← 「戻る」の遷移（プレイ画面を履歴に残さない）
└── _games/
    ├── types.ts                ← Direction / GameProps / GameDefinition
    ├── registry.ts             ← slug → GameDefinition
    ├── useDirectionControls.ts ← 矢印キー / WASD / スワイプの共通フック
    ├── game2048/               ← DOM 型の例
    └── snake/                  ← Canvas 型の例
```

- ヘッダー・フッターは、ルートレイアウトの `HideOnFullscreen` が `/play/` で非表示にする
- スコア登録とプレイ履歴の記録は、外枠がゲーム終了時に自動で行う。ゲーム側で API を呼ぶ必要はない
- プレイ回数（`playCount`）は、プレイ画面を開いたときに外枠（`_hooks/useRecordPlay`）が `POST /contents/{slug}/plays` で1回数える（ログイン不要。リスタートでは数えない。スコア登録では増やさない）
- `page.tsx` はコンテンツの type で外枠を出し分ける（GAME → `GamePlayView`、TOOL → `ToolPlayView`）。ツールについては `tool-design.md`
- 効果音の共通部品は `_sound/`（`audio.ts` の `primeAudio()`、`mixer.ts` の `openChannel()`（残響・左右の位置・オン・オフ）、`instruments.ts`（楽器のもと。打楽器・弦・金属・声・風切り音など）、`samples.ts`（録音素材を読み込む `createSampler()`）、`phrases.ts`（音を並べる `notes()`・`run()` と、共通の一般音 `countdown`・`refuse`）、`soundSetting.ts` のオン・オフ）。**ほかのゲームの音を使いまわさない**。作る前に「場所・材質・楽器・音階」を題材から決め、よく鳴る音・クリア・ゲームオーバーはそのゲーム専用に作る（既存のゲームと楽器や素材が重ならないか、各 `sounds.ts` の先頭のコメントで確かめる）。共通でよいのは秒読みとできない操作だけ。単純な波形の「ピッ」という音は使わない。素材は `public/sounds/<ゲーム名>/` に置く。CC0 だけにし、`scripts/convert-sounds.mjs` で WAV にして、`public/sounds/README.md` に出どころを書く。ゲームに効果音を付けるときは、registry で `sound: true` にする（ヘッダーに音のオン・オフボタンが出る）。音はゲームの `sounds.ts` に関数としてまとめ、`openChannel()` が null なら何もしない（例: `blockPuzzle/sounds.ts`）。スマホでは指を離したとき（`pointerup`）でないと音を鳴らせるようにならないので、`primeAudio()` は押したときと離したときの両方で呼ぶ
- ランキングは `ORDER BY best_score DESC`（高いほど上位）。スコアは `int`

## 2. 外枠とゲームの取り決め

`_games/types.ts`（実際のファイルが正）:

```ts
export type GameProps = {
  onScoreChange: (score: number) => void; // スコアが変わるたびに呼ぶ（累計スコアを渡す）
  onGameOver: (score: number) => void;    // ゲーム終了時に最終スコアで1回だけ呼ぶ
  paused: boolean;                        // pausable のゲームのみ。停止中は時間を進めず入力も受けない
};

export type GameDefinition = {
  component: ComponentType<GameProps>;
  pausable: boolean;          // 時間で進むゲームは true（一時停止ボタン・自動停止が付く）
  size: "compact" | "wide" | "full" | "screen"; // screen: ヘッダーの下を余白なしで全部使う（スコア欄・操作説明なし） / compact: 最大 480px / wide: 画面の高さに収まる範囲で最大 720px / full: 最大 1080px（横に長い盤面。高さに収めるのはゲーム側。二角取りで追加。ひとりビリヤードは横長の画面で台を横向きにして使う）
  controls: { pointer: string; touch: string }; // 盤面の下に出す操作説明
};
```

registry への登録（`dynamic` + `ssr: false` は必須）:

```ts
"<slug>": {
  component: dynamic(() => import("@/app/play/[slug]/_games/<name>/<Name>Game").then((mod) => mod.<Name>Game), {
    ssr: false,
  }),
  pausable: true,
  size: "wide",
  controls: { pointer: "矢印キー / WASD で操作 ・ スペースで一時停止", touch: "スワイプで操作" },
},
```

`ssr: false` にする理由: 初期盤面を乱数で作るため、サーバーとクライアントで HTML が一致せず、ハイドレーションエラーになる。クライアントでだけ描画すれば、`useState` の初期値で乱数や `localStorage` を直接使える。

リスタートすると、外枠は `key` を変えてゲームのコンポーネントを作り直す。ゲーム側でリセット処理を持つ必要はない。

## 3. ゲームのファイル構成

`docs/architecture.md` の層の分け方（UI / Hooks / Utils）に合わせる。

| ファイル | 役割 |
|---|---|
| `logic.ts` | ルール。React 非依存の純粋関数。乱数は引数 `random: () => number = Math.random` で差し替え可能にする（テストのため） |
| `constants.ts` | 調整用の値・配色・ラベル。ユーザーが調整しそうな値には、何の値かコメントを付ける |
| `<Name>Game.tsx` | コンポーネント（`"use client"`）。描画と、開始前の案内などのオーバーレイ |
| `use<Name>Game.ts` | 状態・ゲームループ・外枠への通知 |
| `draw.ts` | Canvas 型のみ。描画関数（React 非依存） |
| `stages.ts` など | ステージ定義など、データとして増やせるもの |

import は `@/` から始める（相対パスは使わない）。

## 4. 実装パターン

### DOM 型（2048）: 盤面が小さく、ターン制のもの

- 状態は `useState`。最新の状態は `useRef` にも持ち、連続入力でも直前の結果に続けて計算する
- 外枠への通知（`onScoreChange` / `onGameOver`）は、入力を処理したイベントハンドラの中で直接呼ぶ（effect は使わない）
- タイルの移動アニメーション: 外側の要素で `transform: translate(...)` + `transition`、内側の要素で拡大縮小の keyframes を担当する（transform の衝突を避ける）
- 要素を ID 順に並べて、React に既存の DOM の並び順を変えさせない（並び替えると transition が途切れる）
- 盤面に `@container` を付け、文字サイズを `cqw` で指定すると、盤面の大きさに追従する

### Canvas 型（スネーク）: 時間で進むもの・描画するものが多いもの

- 毎フレーム変わる状態は `useRef` で持つ。React の state にするのは、表示を切り替える必要があるもの（`phase`、盤面の上に出す情報など）だけ
- `requestAnimationFrame` のループで経過時間を足していき、1マスの間隔を超えたら `step()` を呼ぶ
  - フレーム間隔の上限（`MAX_FRAME_DELTA`）を設ける。タブから戻ったときに、まとめて何マスも進むのを防ぐ
  - `paused` の間は経過時間を足さない
- props の最新値（`paused`・コールバック）は、effect の中で ref に写してループから参照する。ループの effect を作り直さないため
- Canvas のサイズ: `ResizeObserver` で親の幅を測り、`canvas.width = 幅 × devicePixelRatio` にする。描画前に `ctx.setTransform(ratio, 0, 0, ratio, 0, 0)` をかける
- 動きを滑らかにするには、前のマスと今のマスの間を `経過時間 / 間隔` で補間して描く
- `phase`: `"ready"`（最初の入力待ち）→ `"running"` → `"over"`。最初の入力でスタートすると、開始直後に事故で死ぬことがない

## 5. 入力

`_games/useDirectionControls.ts` を使う。

- `useKeyboardDirection(onDirection)`: 矢印キー / WASD。入力欄への入力と、修飾キー付きの入力は無視する。矢印キーのスクロールも止める
- `useSwipeDirection(onDirection, { continuous })`: 戻り値の props を盤面の要素に渡し、その要素に `touch-none` を付ける
  - `continuous: true` にすると、指を離さずに続けて曲がれる（スネーク向け）
  - 盤面の上に置いたボタンの操作は、スワイプとして扱わない（ポインターを捕捉するとクリックが発生しなくなるため）
- スペース / P キーは外枠の一時停止が使う。ゲーム側でスペースを使いたいときは、registry の `pauseKeys`（例: `{ keys: ["p", "P", "Escape"], label: "P キー" }`）で一時停止のキーを変える。`label` は一時停止中の「〇〇でも再開できます」に出る

`_games/usePointerControls.ts`（ブロック崩しで追加）:

- `usePointerControls({ targetRef, onMove, onTap })`: 指・マウスの位置を、基準の要素（Canvas など）に対する 0〜1 の割合で `onMove` に渡す。動かさずに押して離すと `onTap`
  - マウスは押さずに動かすだけでも追従する。指は触れている間だけ追従する
  - 戻り値の props を盤面の要素に渡し、`touch-none` を付ける

キーを押し続ける操作（ブロック崩しの ← →）は、`keydown` / `keyup` で押されているキーの集合を ref に持ち、ゲームループで読む。ウィンドウの `blur` で集合を空にする（押しっぱなしの扱いになるのを防ぐ）。

`_games/useGridPointer.ts`（ジュエルマッチで追加、マインスイーパーで長押し・右クリックを追加）:

- `useGridPointer({ rows, cols, targetRef, onTap, onSwipe, onLongPress, onSecondaryTap })`: マス目の要素（`targetRef`）上で押したマスを `onTap(cell)` に、押したマスから一定距離動かした方向を `onSwipe(cell, direction)` に渡す（1回の操作で1回だけ）
  - `onLongPress`: 動かさずに 400ms 押し続けたマス。発生したら離したときの `onTap` は呼ばない
  - `onSecondaryTap`: マウスの右クリックで押したマス
  - どちらかを渡すと、戻り値の `onContextMenu` がブラウザのメニュー（右クリック・スマホの長押し）を止める。盤面の要素には `select-none` と `[-webkit-touch-callout:none]` も付ける（iOS の長押しメニュー対策）
- 「タップで選んで隣をタップで入れ替え」のような選択状態は、ゲーム側で持つ

`_games/Confetti.tsx`（ソリティアのクリアで追加）:

- `<Confetti count={数} />`: クリア・達成のときの紙吹雪。親の要素（`relative`）いっぱいに重ねて舞わせる。出したときに1回だけ動きを決めるので、出したままにしてよい（終わると見えなくなる）。動きを減らす設定では出さない（2048 の達成でも使用）

`_games/HoldButton.tsx`（ブロックドロップで追加）:

- スマホで画面に出す操作ボタン。`onPress`（押した瞬間。クリックを待たない）と `onRelease`（離した・外れた・中断された）を伝える。ポインターを捕捉するので、指が少しずれても押したままの扱いになる
- 押しっぱなしの連続移動は、ボタンではなくゲームループで扱う（キーボードと同じ仕組みに乗せる。ブラウザのキーの繰り返し `event.repeat` は無視する）
- PC では `pointer-fine:hidden` で隠す。ボタンのぶん盤面の高さが減るので、`pointer-coarse:max-w-[...]` で盤面の最大幅も変える

`_games/useDragDrop.ts`（ブロックパズルで追加）:

- `useDragDrop<T>({ touchLift, onStart, onMove, onDrop, onCancel, disabled })`: 物を持って運んで置く操作。戻り値の `dragHandlers(item)` を持ち上げる要素に渡し、`touch-none` を付ける。運んでいる間は `drag`（`item` と表示位置 `point`）が入る
  - `point` は画面の座標。指・ペンのときは `touchLift`（px）だけ上にずらした位置になる（指で隠れないようにする）
  - 置けるかどうか・どこに吸い付けるかはゲーム側で判断する。ブロックパズルでは、ピースの中心を `point` に合わせ、左上がいちばん近いマスに置く。予告（置かれるマス・消えるライン）は `onMove` で state に入れる（盤面の位置は ref で測るため、レンダー中には計算できない）
  - 運んでいる物は `createPortal` で `document.body` に固定表示する。持ち上げた元の要素は消さずに `opacity-0` にする（指の操作がその要素に結び付いているため）

`_games/canvasEffects.ts`（スターシューターで追加）:

- Canvas のゲームの演出。`createCanvasEffects()` で作り、`burst`（破片）・`addPopup`（得点の浮き上がり。暗い縁取り付き）・`addRing`（広がる輪）・`shake`（揺れ）で足す。ゲームループで `updateCanvasEffects(effects, dt)`、描画では盤面の前に `applyShake`、最後に `drawCanvasEffects`
- ロジックは「起きたこと」をイベントの配列で返し、フックがイベントから演出と効果音を足す（`useStarShooter.ts` の `playEvents`）。同じ音が1フレームに重なるときは間を空ける
- ブロック崩し・ブロックドロップ・エンドレスジャンプは、それぞれの draw.ts に同じような演出を持ったまま（置き換えると見た目が変わるため、手を入れるときに移す）

スターシューターのスマホ操作は、指が動いた分だけ自機を動かす（触れた位置に自機を寄せると、指で自機が隠れる）。端で止まった分は指の基準をずらし、指を戻したらすぐ自機も戻るようにしている。

`_games/useGridTrace.ts`（ひとふで書きで追加）:

- `useGridTrace({ rows, cols, targetRef, onStart, onEnter, onEnd })`: マス目をなぞる操作。押したマスを `onStart(cell)` に渡し、`true` が返ったらなぞり始める。動かして入ったマスを `onEnter(cell)` に渡す。指を速く動かしてマスを飛ばしても、上下左右に1マスずつ順に呼ぶ（斜めには進まない）
- 盤をなぞった直後（150ms ほど空けても）に下のボタンをタップすると、ブラウザが `click` を出さないことがある（Chromium のタッチ操作で確認）。なぞる盤の下に置くボタンは、`pictureLogic` の `PadButton` のように、指では `pointerup` で反応させる
  - `allowSecondary` を付けると、マウスの右ボタンでもなぞれる（`onStart` の2つ目の引数が true になる。イラストロジックの×印）
  - 線を伸ばす・戻すなどの判断はゲーム側で行う。`onEnter` で受け付けられないマス（壁・となりでないマス）は無視すればよい
  - 線を SVG で描くときは、マスのすき間を `gap` ではなくマスの内側の余白（`p-[3px]`）で作る。マスの中心が `(列 + 0.5) / 列数` にそろい、`viewBox="0 0 列数 行数"` の座標でそのまま結べる

`_games/useGridRect.ts`（10をつくるで追加）:

- `useGridRect({ rows, cols, targetRef, onStart, onChange, onEnd })`: マス目をなぞって四角く囲む操作。押したマスと今のマスを角にした範囲（`{ top, left, bottom, right }`。両端を含む）を、変わるたびに `onChange(rect)` に渡し、離したら `onEnd(rect, canceled)` に渡す。盤面の外まで指を動かしたら、端のマスまでの範囲にする
  - 横長の画面で行と列を入れかえて表示するときは、範囲の上下と左右を入れかえるだけで、盤面の向きの範囲になる（10をつくるの `swapRect`）

`_games/useSwipeTrail.ts`（スパッと斬りで追加）:

- `useSwipeTrail({ targetRef, width, height, trailLife, onStart, onSegment })`: 画面をサッとなぞる操作。押している間の指の動きを、論理座標（幅 `width`・高さ `height`）の線分と速さ（単位 / 秒）にして `onSegment(a, b, speed)` に渡す。マウスはボタンを押している間だけ。`onStart` が `false` を返すと、その押し方ではなぞらない（始める前のタップなど）
  - 速く動かしたときの途中の点も `getCoalescedEvents` で拾う。当たりは「線分と円の距離」で調べる
  - 戻り値の `trailRef` に最近の点が残るので、ゲームループで `prune(今の秒)` してから描く。点の `stroke` が違うものはつながない（続けてなぞった別の線が1本につながって見えた）
  - 「ゆっくりなぞると切れない」は、ゲーム側で `speed` を見て決める（スパッと斬りは 220 単位 / 秒以上）

`_games/playingCards.ts` と `_games/PlayingCard.tsx`（ソリティアで追加）:

- カードは 0〜51 の番号（÷13 の商がマーク、余り＋1 が数字）。マークの並びは ♠♥♦♣ で、`isRed`・`rankLabel`・`cardName`（読み上げ用）・`shuffledDeck` がある
- `PlayingCard` は1枚の見た目。大きさは親の要素で決める（`size-full`）。中の文字は `cqw` でカードの幅に合わせる。**カード自身の角丸や余白に `cqw` を使わない**（`cqw` は自分ではなく外側のコンテナが基準になり、カードが丸く描かれた）。% で指定する
- ソリティアは、52枚をカードの番号順に並べた絶対配置の要素にし、位置（`transform`）だけを変えて動かしている（並び順を変えないので transition が途切れない）。直前に動いたカードは z-index を上げ、ほかの山の下をくぐらないようにする

`_games/circlePhysics.ts`（まるっとマージで追加）:

- 円だけの物理演算。`stepCircles(bodies, world, dt)` で重力・移動・重なりの解消（重さは面積に比例）・跳ね返りと摩擦・見た目の回転（`angle`・`spin`）を進め、ふれている円の組（`contacts`）を返す。合体などのルールは、ゲーム側で `contacts` を見て行う
- **時間はいつも `CIRCLE_STEP`（1/120 秒）ずつ進める。** ゲームループで `accumulateSteps({ time }, dt)` を呼び、返った回数だけ進める（余りは次に持ち越す）。画面の速さで動きが変わると、ランキングが端末で有利・不利になるため
- 重なりの解消の回数（`iterations`）が少ないと、玉が積み重なったときに沈み込む。まるっとマージは 10 回。動きは、スクラッチパッドで自動で落とし続けるシミュレーション（壁の外に出ないか・重なりの最大・1回あたりの点）で確かめた

- ピンボールで、円と線の当たりを足した。`collideCircleSegment(circle, segment, { thickness, restitution, friction, surfaceVelocity })` は、重なっていたら押し出して跳ね返し、当たった点・向き・近づいていた速さを返す。動く板（フリッパー）は `surfaceVelocity` で板の速さを渡す。`collideCircleCircle` は動かない円（バンパー）
- **線のすぐ裏に玉が入り込める配置にしない。** 押し出す向きは「線から玉の中心へ」なので、玉の中心が線の裏側にあると外へ押し出される（ピンボールで、壁から離して置いた的の裏に玉が入り、台の外へ飛んだ）。的は壁にくっつけて置く
- 角の丸い板（太さのある線）の根元と坂をつなぐときは、坂を板の上の面につなぐ。根元の丸みが段差になり、玉が止まる
- **摩擦を「当たるたびに一定の割合で減らす」にしない。** 細かい幅で進めると、乗って転がっているだけの玉にも1秒に何百回もかかり、ほぼ止まる（ピンボールで、フリッパーの上の玉がほとんど転がらなかった）。`collideCircleSegment` の摩擦は、押し返した速さに比例させている
- 速い玉は、1回に動く距離が玉の半径より十分小さくなる幅で進める（ピンボールは 1/480 秒・速さの上限 1900）。シミュレーションで「台の外に出た回数」と「止まったままの時間」を数えて確かめる
- 乱数を使うもの（アイテムの出る場所・種類）は、状態に乱数の種（`seed`）を持たせて、ロジックの中で進める。テストやシミュレーションで同じ種から同じ流れを再現できる（ピンボール）

`_games/useCpuTurn.ts` と `_games/TurnIndicator.tsx`（リバーシで追加）:

- `useCpuTurn({ turnId, think, onMove, delayMs, extraDelayMs })`: CPU の手番ごとに番号（`turnId`）を変えると、少し待ってから `think()` で手を決め、`onMove(手)` に渡す。CPU でない番は `null`。相手がパスして CPU が続けて打つときも、番号を変えれば次の手を考え始める。待ち時間は計算にかかった時間を含める（強い CPU でも待ち時間が延びない）
- 計算は同期で行う。重い読み（深い探索）を入れるときは、スマホでも待ち時間の上限（0.8 秒）に収まるかを確かめる
- `TurnIndicator`: 両者の名前・印・値（石の数など）を左右に並べ、手番の側を枠で強調する

ほかの入力が必要なゲームでは、同じ考え方で共通フックや部品を追加する。

### 演出を順番に再生するゲーム（ジュエルマッチ）

ロジックが「入れ替え後 → 消えたあと → 落ちたあと」の盤面を段階ごとに返し、フックが `await wait(ms)` で順に表示する。
`wait` はコンポーネントがなくなっていたら `false` を返し、その時点で再生をやめる（リスタートで作り直されたとき）。
制限時間はゲーム側で持ち、時間切れのときに再生中なら、連鎖が終わってから終了する。

## 6. スタイルとアニメーション

- サイトの配色は `globals.css` のトークンを使う（背景 `#f8fafc` / メイン `#2563eb`、ライトモードのみ）。Canvas の色は、Tailwind の色の値を `constants.ts` の `COLORS` に書く
- 盤面の枠は `rounded-2xl bg-slate-300` で統一している
- keyframes は `globals.css` の「プレイ画面のアニメーション」の `@theme` ブロックに追加し、`animate-*` クラスで使う。既存: `tile-appear` / `tile-pop` / `score-gain` / `shake` / `stage-banner`
- アニメーションには `motion-reduce:` の代替（無効化）を付ける
- 「PC は〇〇、スマホは〇〇」の出し分けは `pointer-fine:` で行う
- 高さの低い画面（700px 未満）は `short:`。外枠のスコア表示が1行になり、余白も詰まる。盤面の幅を「画面の高さ − 上の表示」で決めるゲームは、`short:` のときの引く高さを小さくする。**決めたら Playwright で canvas などの位置を測り、盤面の下端が画面に収まるか、余りすぎていないかを確かめる**（エアホッケーでは、スマホ小 360×640 で台の幅が 244 → 303px になった）
- UI 部品は `@/components/ui` の `Button` / `Text` / `Dialog` を使う。アイコンは `lucide-react`

## 7. ハマりどころ

- **ファイルの書き換えは Edit ツールで行う。** perl や sed で複数行をまとめて置換したとき、区切り文字の衝突でファイルの先頭にゴミが入り、構文エラーになったことがある
- **新しい Next.js（16）の API を使う前に `node_modules/next/dist/docs/` を確認する**（`AGENTS.md` の指示）
- `react-hooks` の lint: effect の中で直接 `setState` しない。ref はレンダー中に読み書きしない（ただし `if (ref.current === null) ref.current = ...` の遅延初期化は可）
- 外枠に機能を足したら、既存のゲーム（2048・スネーク）の registry 定義と、挙動に影響がないかを確認する
- **動きを途中で切り替える敵は、切り替えの前後で位置がつながるようにする。** スターシューターで「敵が出てきたあと横に瞬間移動する」と言われた。原因は、止まる敵が「着いた瞬間から `baseX + sin(出てきてからの時間)` で揺れ始める」作りで、着いた時点の揺れの途中の位置へ飛んでいたこと（双子機も、入ってくる位置と戦いの計算上の位置が 20px ずれていた）。揺れは降りてくる間から始め、入ってくる位置は戦いの式の t = 0 に合わせた。**確かめ方**: シミュレーションで敵に番号を付け（`{ ...e }` で複製されても残る）、1フレームの移動量がいちばん速い敵の速さを超えたものを数える
- **消えていく演出（破片・光など）の animation は `forwards` か `both` にする。** `backwards` だと、終わったあとに元の見た目（見える状態）に戻り、その場に残る。ブロックパズルの破片で、消えたマスに小さな四角が残り「何のしるしかわからない」と言われた。`animation-delay` で順にずらすものは、待ち時間の間も最初の見た目にするため `both` にする
- **`aspect-square` に余白（`p-2` など）を付け、中を `size-full`（`h-full`）で広げない。** iPhone の Safari は余白を引かずに 100% を計算し、余白の分だけ下がはみ出して切れる（なかまはずれ探しで、いちばん下の行が見切れた。Chromium では起きないので、Playwright の画像では気づけない）。中の要素を `absolute inset-2` にする
- **盤面の中で大きな z-index を使うときは、盤面の要素に `isolate` を付ける。** ソリティアでカード（z-index 最大 1000 以上）がリザルトのダイアログより前に出た。`isolate` で重なりの順番を盤面の中に閉じ込める
- **スマホで盤面の幅を画面の高さから絞ると、カードやマスが小さくなって操作しづらい。** ソリティアで「操作エリアが狭い」と言われた（iPhone で幅が約 300px まで縮んでいた）。高さで絞るのは PC とタブレットにし、スマホ（`pointer-coarse:max-sm:`。指で操作する・幅 640px 未満）は画面の幅いっぱいに使う（タブレットまで幅いっぱいにすると、縦に長くなって盤面の下が 70〜80px はみ出した）
