# フロントエンドアーキテクチャ設計書

---

# 1. アーキテクチャ概要

本フロントエンドは Next.js（App Router）をベースとし、  
以下の3つの原則に基づいて設計されています。

---

## 設計原則

### ① 画面単位の責務完結（Colocation設計）
- 画面に必要なロジック・UI・型定義を画面内に集約
- 「その画面を開けばすべて理解できる」構造

---

### ② 関心の分離（Separation of Concerns）

|層|責務|
|--|--|
|UI層|表示・イベント処理|
|Hooks層|状態管理・ユースケース|
|Services層|API通信|
|Utils層|純粋関数|
|Libs層|基盤・外部依存|

---

### ③ 再利用と局所性のバランス
- 再利用されるものは共通化
- 画面専用はローカルに保持
- 過度な共通化は避ける

---

# 2. 全体アーキテクチャ構造

```text
UI Layer (React / Next.js)
        ↓
Hooks Layer (Business Logic)
        ↓
Services Layer (API Communication)
        ↓
Backend API (Spring Boot)
        ↓
Database (PostgreSQL)
```

---

# 3. レイヤー詳細

---

## 3.1 UI Layer（Presentation Layer）

### 役割
- 画面描画
- ユーザー操作
- イベントハンドリング

### 特徴
- ビジネスロジックを持たない
- hooksを呼び出すだけ
- 再利用可能UIはcomponentsへ

---

## 3.2 Hooks Layer（Application Logic）

### 役割
- ユースケース実行
- 状態管理（Jotai / TanStack Query）
- API呼び出し制御

### 例

- useGameDetail
- useRanking
- useFavorite
- useAuth

### 特徴
- UIとAPIの中間層
- 再利用可能なロジック単位

---

## 3.3 Services Layer（API Layer）

### 役割
- API通信
- エンドポイント管理
- Request/Response整形

### 特徴
- fetch / axiosのみ担当
- UI・Hooksに依存しない

---

## 3.4 Utils Layer（Pure Functions）

### 役割
- 純粋関数
- データ変換
- 計算処理

### 特徴
- React非依存
- 副作用なし

---

## 3.5 Libs Layer（Infrastructure Layer）

### 役割
- 外部ライブラリ初期化
- 設定管理
- 共通インスタンス管理

### 例
- axios client
- TanStack Query client
- zod schema

---

# 4. データフロー設計

---

## 基本フロー

```text
Page (UI)
  ↓
Custom Hook
  ↓
Service
  ↓
API (Spring Boot)
  ↓
Database
```

---

## 例：ランキング取得

```text
RankingPage
  ↓ useRanking()
ranking hook
  ↓ rankingService.getRanking()
services
  ↓ /contents/{slug}/ranking
backend
  ↓ PostgreSQL
```

---

# 5. ディレクトリ構造方針

## 5.1 画面単位構造（Colocation）

```text
app/contents/[slug]
  ├ page.tsx
  ├ _components
  ├ _hooks
  ├ _utils
  ├ _types
  ├ _constants
```

### 特徴
- その画面に必要なものはすべて内包
- 画面単体で理解可能

### HOME画面（`/`）の扱い
- HOME画面はルートグループ `app/(home)/` に置く（`(home)` はURLに含まれないため、パスは `/` のまま）
- `app` 直下には `layout.tsx` / `globals.css` / `not-found.tsx` などルーティング基盤のみを置き、画面専用の `_components` 等は置かない
- これにより「`app/_components` = 全体共通？」という誤読を防ぎ、共通部品は `src/components` に一本化する

### URLクエリで状態を切り替える画面の読み込み中表示（コンテンツ一覧）
- コンテンツ一覧は、種類をパス（`/games`・`/tools`・両方は `/contents`）で、並び順・ページ・検索語・カテゴリを URL のクエリで持つ。種類をパスにしたのは、検索エンジンに種類ごとの一覧を別のページとして扱ってもらうため（2026-12-14。以前の `/contents?type=GAME` などは `proxy.ts` で 308 で転送する。`next.config.ts` の `redirects` では転送先に `type` が残るため）
- 一覧の中で種類だけ・クエリだけを変える移動のどちらも、同じ `ListNavigation` で扱う（種類のタブはパスが変わる移動になる）クエリだけが変わる移動では、Next.js は新しい画面ができるまで前の画面を表示し続け、`loading.tsx` も使われない。そのままでは押しても固まったように見える
- そこで一覧の中の移動はすべて `(list)/_components/ListNavigation.tsx` を通す（リンクは `ListLink`、検索は `navigate`）。transition の中で移動し、`useOptimistic` で「移動先のパスとクエリ」と「取得中」を押した瞬間に反映する
  - 見出し・タブ・検索・並び順（`ListHeader`）は URL だけで決まるため、取得中も移動先の状態で表示する
  - 件数と一覧は `PendingSwap` で取得中はスケルトン（`ListSkeletons.tsx`）にする
- 初めて開いたときは、見出しを先に出し、件数と一覧は `Suspense` で取得できたところから表示する。ほかの画面から一覧へ移るときは `loading.tsx` でスケルトンを出す
- `useSearchParams` を使う部品はビルド時の HTML（URL が分からない）用に `Suspense` で囲む必要がある（`loading.tsx` の `ListHeaderSkeleton`）
- 以前は `loading.tsx` を置くと、サーバー起動直後の最初のクエリ変更（検索欄の × での検索解除など）で画面が切り替わらない現象があった（Next.js 16.2.10）。Next.js 16.5.0 と今の作りでは、開発サーバー・本番ビルドとも起きないことを確認した（2026-12-03）
- E2E（`e2e/contents.spec.ts`）で、一覧の取得を止めて取得中の表示を確かめている

### SEO（検索エンジン向けの情報）
- ページのメタデータは `lib/seo.ts` の `pageMetadata` で作る（タイトル・説明・正規 URL・共有用の画像・noindex）。`openGraph` や `twitter` は子のページで書くと親の値がまるごと置き換わるため、画像も含めて毎回すべて指定する
- タイトルはルートレイアウトの `title.template` で「〇〇 | ピコプラ」になる（ページでは「| ピコプラ」を書かない）
- 詳細画面のタイトルは `contents/[slug]/_utils/detailTitle.ts` で決める。ふつうは「名前｜無料で遊べるブラウザゲーム」で、Search Console で検索されている言葉が分かったものは、slug ごとに個別のタイトルを書く。画面の見出し（h1）は名前のままにする
- 一覧のタイトルは `(list)/_constants/list.ts` の `LIST_SEO_TITLE`、深淵の墓標は `abyss/_constants/entry.ts` の `ABYSS_SEO_TITLE`（どちらも画面の見出しとは別）
- ツールの画面（`/play/:slug`）は noindex なので、検索で探されている中身（和暦・西暦の早見表など）は、詳細画面にも出す（`WarekiChartCard`）
- ヒーローのスライダーは並びを3つ置くため、写しの中身（`copyContent`）では見出しのタグを使わない。ページの h1 は1つにする
- 存在しない URL は `app/not-found.tsx`（日本語の案内と一覧へのリンク）を出す
- ホームの下には「ピコプラとは」の紹介文（`(home)/_components/AboutSection.tsx`）を置き、サイト名と「無料・ブラウザゲーム・便利ツール」を文章で伝える。カードだけでは、何のサイトかが検索エンジンに伝わりにくいため
- 検索から来てもらう入口は、ホーム・一覧（種類ごと）・詳細。プレイ画面・キーワード検索の結果・ログインした人だけのページは noindex にする
- 詳細画面には構造化データ（ゲームは `VideoGame`、ツールは `WebApplication`、あわせて `BreadcrumbList`）を `components/common/JsonLd` で出す（`contents/[slug]/_utils/structuredData.ts`。深淵の墓標は `abyss/_utils/structuredData.ts`）。ホームには `WebSite` と `Organization` を出す
- よくある質問（API の `faq`）があれば、詳細画面に「よくある質問」（`FaqCard`。折りたたまずに全部出す）と構造化データの `FAQPage` を出す。両方に同じ内容を出し、構造化データだけに質問を書かない。Google は FAQ のリッチリザルトを 2026-05-07 に終了したため、検索結果の見た目ではなく、ページの中身を厚くするのが目的
- 共有用の画像は、詳細・プレイ画面はゲーム・ツールのサムネイル、それ以外は `app/opengraph-image.tsx`（ロゴ入りの画像）
- サイトマップ（`app/sitemap.ts`）は API からゲーム・ツールを取得して作る。contents に登録すれば自動で載る。運営者情報・規約・お問い合わせも載せる
- サイトマップの更新日（lastmod）は、詳細は API の `updatedAt`（中身を変えた日時。プレイ回数などでは変わらない）、ホーム・一覧は載っているものの中で一番新しい `updatedAt`
- `constants/site.ts` の `SITE_INDEXABLE` で、検索エンジンへの登録を切り替える。2026-12-06 の一般公開で `true` にした（`false` にすると、`robots.txt` ですべて拒否し、全ページを noindex にする）
- E2E（`e2e/seo.spec.ts`）で、正規 URL・構造化データ・noindex・サイトマップを確かめている

### アクセス解析（Google アナリティクス 4）
仕様（送るイベントと項目）・設計（シーケンス図）・イベントを足すときの手順は [analytics.md](./analytics.md) にまとめている。要点:
- 本番のドメインで開いたときだけ計測する。イベントは `lib/analytics.ts` の `trackEvent` で送り、送れるイベントは `AnalyticsEvents` に型で決めてある
- `window.gtag` を直接呼ばない（`trackEvent` が送る前に gtag を準備するため。直接呼ぶと、ページを開いた直後のイベントが捨てられる）
- イベントを足したら、analytics.md の仕様とプライバシーポリシーも更新する

### 運営者情報・規約・ポリシー（`/about`・`/privacy`・`/terms`・`/contact`）
- ルートグループ `app/(legal)/` に置き、共通の見た目は `(legal)/_components/LegalDocument.tsx` を使う
- プライバシーポリシーには「実際に集めている情報と、送っている外部サービス」を書いている。**集める情報（DB のカラム・Cookie・ブラウザへの保存）や外部サービス（アクセス解析など）を足したら、プライバシーポリシーも直し、`constants/site.ts` の `LEGAL_UPDATED_AT` を更新する**
- お問い合わせは Google フォームへのリンク。URL は `constants/site.ts` の `CONTACT_FORM_URL`（空にすると「準備中」と出す）。プライバシーポリシーで個人情報の開示などの請求の窓口にしているため、空にしない。フォームの項目（お問い合わせの種類）は、お問い合わせ画面の「受け付けている内容」とそろえている
- 運営者の氏名・住所は載せず、「お問い合わせがあれば遅滞なく回答する」としている（プライバシーポリシー・運営者情報の両方）
- 運営者情報（`/about`）は、サイトの紹介（何ができるか）と運営者・連絡先を載せる。運営者はハンドルネーム「mono」で載せる（本名は使わない、とユーザーが決めた）。広告の審査（AdSense）とサイトの信頼性のため。ゲーム・ツールの種類を大きく変えたら紹介文も直す
- **広告（Google AdSense など）を入れるときは、プライバシーポリシーに、送る情報・目的・送り先の事業者・パーソナライズ広告の無効化の方法を追記する**（電気通信事業法の外部送信規律と、広告事業者のポリシーで求められるため）
- 利用規約の責任の条項は、「故意・重過失なら賠償、それ以外の過失なら直接かつ通常の損害の範囲で賠償」としている。「責任を負わない」と言い切る条項を足すときは、この条項（「責任の制限」）に従う形にする（消費者契約法 8 条で、責任を全部免除する条項は無効になるため）
- 利用規約を利用者に不利な形で変えるときは、変更後の内容と効力発生日を事前にこのページで知らせる（民法の定型約款の変更）

### プレイ画面とゲーム本体
- プレイ画面（`/play/[slug]`）はヘッダー・フッターを出さない全画面とする。Provider・ログインモーダルは共通で使うためレイアウトは分けず、ルートレイアウトの `components/layout/HideOnFullscreen` が `constants/routes.ts` の `FULLSCREEN_PATH_PREFIXES` に一致するパスでヘッダー・フッターを出さない
- 外枠（`_components/GamePlayView`）がスコア表示・リスタート・一時停止・リザルト・スコア登録を受け持ち、ゲーム本体は `_games/types.ts` の `GameProps`（`onScoreChange` / `onGameOver` / `paused` / `onRankedChange`）だけで外枠とやり取りする
- ランキングに入らないモードがあるゲームは、そのモードを選んだら `onRankedChange(false)` を呼ぶ。外枠はスコア欄を隠し、ゲームはその間 `onScoreChange`・`onGameOver` を呼ばない。リスタートで `true` に戻る（ミニゴルフのステージから使用）。ゲームの進み具合などをこのブラウザに覚えておくときは、ツールと同じ `_hooks/useStoredState.ts` を使う
- 時間で進むゲームは `registry.ts` で `pausable: true` にする。外枠が一時停止ボタン・スペースキー・タブ切り替え時の自動停止を受け持ち、ゲーム本体は `paused` の間は時間を進めず操作も受け付けない。スペースをゲームの操作に使う場合は、`pauseKeys` で一時停止のキーと案内のキー名を変える（例: ブロックドロップは P / Esc）
- 盤面の最大幅は registry の `size` で決める（`compact` 480px / `wide` 画面の高さに収まる範囲で 720px / `full` 1080px）。`full` は横に長い盤面向けで、画面の高さに収めるのはゲーム側で行う（`screen` はヘッダーの下を余白なしで全部使う。スコア欄・操作説明は出さず、遊び方の案内とスクロールはゲーム側で受け持つ。第七採掘基地で追加）（例: 二角取りは、幅と画面の高さから牌の大きさを決め、縦長の画面では行と列を入れかえる。ひとりビリヤードは、横長の画面で台を横向きに描く）
- スマホで画面に出す操作ボタンは `_games/HoldButton.tsx` を使う。押した瞬間（`onPress`）と離した瞬間（`onRelease`）を伝え、押しっぱなしの連続移動などはゲーム側で扱う
- 方向入力（矢印キー / WASD / スワイプ）は `_games/useDirectionControls.ts`、指・マウスの位置での操作（パドルなど）とタップは `_games/usePointerControls.ts`、マス目のゲームでのマスのタップ・マスからのスワイプ・長押し・右クリックは `_games/useGridPointer.ts`、物を持って運んで置く操作（ドラッグ＆ドロップ。指で操作するときは指より上に表示する）は `_games/useDragDrop.ts`、マス目をなぞる操作（線をつなぐ。速く動かして飛ばしたマスも1マスずつ順に伝える）は `_games/useGridTrace.ts`、マス目をなぞって四角く囲む操作（範囲を選ぶ）は `_games/useGridRect.ts`、画面をサッとなぞる操作（なぞった線分と速さを伝え、軌跡を描くための点を残す）は `_games/useSwipeTrail.ts` を共通で使う
- トランプを使うゲームは、カードの番号・マーク・数字・切り混ぜを `_games/playingCards.ts`、カード1枚の見た目（表・裏。大きさは親で決め、文字はカードの幅に合わせて変わる）を `_games/PlayingCard.tsx` で共通にする（ソリティアから使用）
- CPU と順番に打つゲームは、CPU の手番を `_games/useCpuTurn.ts`（手番ごとの番号が変わると、少し「考えて」から `think()` の手を `onMove` に渡す。考える時間には計算時間も含める。リスタートで考え中の手を捨てる）、手番の表示（両者の名前・印・石の数などの値と、手番の側の強調・「考え中…」）を `_games/TurnIndicator.tsx` で共通にする（リバーシから使用）。CPU の手番の間に操作を受け付けないのはゲーム側で行う
- Canvas のゲームの演出（破片・得点の浮き上がり・広がる輪・画面の揺れ）は `_games/canvasEffects.ts` を使う。ルールとは分け、ゲームループで時間を進めて描画の最後に描く（スターシューターから使用。ブロック崩し・ブロックドロップ・エンドレスジャンプは、それぞれの draw.ts に同じような演出を持っている）
- **3D（three.js）のゲーム**は、描画を `_games/<ゲーム名>/scene/` に分け、React からは「開く・起きたことを伝える・1コマ描く・押したマスを求める・片付ける」だけを呼ぶ（第七採掘基地 `_games/outpost/scene/battleScene.ts` から使用）。決まりは次のとおり
  - three は約170KB（圧縮後）あるので、`registry.ts` の `dynamic` で読むゲームの中だけで import し、外枠や共通部品からは import しない
  - 形はコードで作る（モデルのファイルは使わない）。部品を1つの形にまとめて頂点に色を持たせ（`kit.ts`）、同じ形は `InstancedMesh` でまとめて描く（`instances.ts`）。種類が多いときは、はじめて出たときに形を作る。影の出る光は1つにし、ほかの明かりは足し算の絵で見せる
  - 細かさは画素の比で最大2倍。重い端末では自動で下げ、次に開いたときも引き継ぐ（`quality.ts`。撮影のときだけ localStorage の値を `high` にすると下げない）
  - 盤を画面より大きく見せて動かすときは、カメラを動かさず、盤全体が収まる絵のどこを何倍で切り取るかを変える（`view.ts` ＋ `setViewOffset`）。画面の部品に隠れない範囲を渡し、盤が離れすぎないように止める。指の操作（1本指で移動・2本指で拡大・ホイール）は `useMapGestures.ts`
  - 3D を描けないブラウザ（`canUse3D`）では案内を出す。描く場所を失ったとき（`webglcontextlost`）は作り直して続ける。閉じるときは、形・絵・描画の道具を全部捨てる
  - マスの画面の上の場所は計算でしか分からないため、盤の `data-cells` に書いておき、自動テスト・撮影で使う
- 円の玉が転がって積み重なる物理演算は `_games/circlePhysics.ts`（重力・円どうしの当たり・壁と床・見た目の回転）。時間はいつも 1/120 秒ずつ進め（`accumulateSteps` で画面の更新と切り離す）、画面の速さ（60Hz・120Hz）でスコアが変わらないようにする（まるっとマージで追加）。円と線（壁・板）・動かない円の当たり（`collideCircleSegment`・`collideCircleCircle`）も持つ（ピンボールで追加）
- リズムゲームは `_games/rhythm/` を共通で使う。`synth.ts`（Web Audio で太鼓・ハイハット・ベース・和音などをその場で鳴らす。音声ファイルは使わない）、`clock.ts`（拍・小節の長さ、たたいた時刻を音の時刻に直す `contextTimeAt`、判定の幅）、`music.ts`（コード進行と、1小節分の伴奏を先に予約する `scheduleBar`）、`useRhythmOffset.ts` と `RhythmCalibration.tsx`（端末ごとの音の遅れを測って保存するタイミング合わせ）。お手本・譜面の音の並びは `pattern.ts`（1拍分の形「タン・タタ・ンタ・タカタ・タタカ」を4つ並べて1小節を作る）。拍はいつも `AudioContext` の時刻で決め、一時停止は `suspend()` で止める（まねっこリズムで追加。まわるリズム・そだつバンド・おりょうりリズムも使う）。`synth.ts` のマリンバ・ベル、`music.ts` の段階（1〜6）で楽器が増える伴奏 `scheduleBand` と最後の和音 `scheduleFinale` は、そだつバンドで追加。ゲームごとに違う楽器を作るときは、`synth.ts` の音のもと `createVoices`（波形の音・雑音・打楽器の響き）を使い、楽器と伴奏はそのゲームのディレクトリに置く（例: おりょうりリズムの `oryouriRhythm/kitchen.ts`。台所の音と、ほかのリズムゲームと違う2ビートの伴奏）
- ゲームを追加するときは `_games/<ゲーム名>/` に本体を作り、`_games/registry.ts` にコンテンツの slug で登録する（DB の `contents` にも同じ slug の行が必要）。登録のない slug は「準備中」を表示する
- ツール（`type: TOOL`）は同じ `/play/[slug]` で、スコアのない外枠 `_components/ToolPlayView`（ヘッダーだけ）に載せる。`page.tsx` がコンテンツの type で外枠を出し分ける。ツールを追加するときは `_tools/<ツール名>/` に本体を作り、`_tools/registry.ts` に slug で登録する。設定や動いている状態をこのブラウザに覚えておくときは `_hooks/useStoredState.ts`、アラーム音は `_tools/useAlarmSound.ts`（鳴らす時刻を Web Audio に予約する）、項目を1つずつ入力する欄（ルーレットの項目・チーム分けのメンバー）は `_tools/ItemListEditor.tsx`、− / ＋ で数を選ぶ部品（人数・チーム数）は `_tools/Stepper.tsx` を使う
- BGM は `_sound/bgm.ts` の `useBgm(曲, 盛り上がり, 一時停止中か)` で流す（第七採掘基地 `_games/outpost/music.ts` から使用）。曲は各ゲームの `music.ts` に「16分音符1つぶんを鳴らす関数」として書き、効果音と同じ楽器（`instruments.ts`）と音割れ防止（`mixer.ts`）を通す。音声ファイルは使わないので、場面に合わせて楽器を増減でき（盛り上がり）、変わるのは小節の頭。タブを離れたら止め、一時停止中は小さくし、大きな効果音の前では `duckBgm()` で下げる。ほかの音楽を聞きながら遊ぶ人のために、BGM だけのオン・オフ（`soundSetting.ts`）があり、registry で `music: true` にすると一時停止の画面に出る。ヘッダーの音のボタンは、効果音と BGM の両方を消す
- 効果音は `_sound/audio.ts`（共通の AudioContext。操作のときに `primeAudio()` を呼んでから鳴らす。iPhone では `audioSession` を、効果音は `ambient`（ほかのアプリの音楽を止めずに混ぜる。マナーモード中は鳴らない）、タイマーのアラームは `primeAudio("alarm")` で `playback`（マナーモード中でも鳴らす）にする）を使い、`_sound/soundSetting.ts` のオン・オフ設定に従う。音は各ゲームの `sounds.ts` で、録音素材と合成音を重ねて作る。`mixer.ts` の `openChannel()`（残響の量と左右の位置を決めた出口。音がオフなら null。全体の残響と音割れ防止もここ）を開き、`instruments.ts`（楽器のもと。打楽器の響き `strike`・弦 `pluck`・金属や電子音 `fm`・伸びる音 `tone`・声 `voice`・風切り音 `sweep` など）と `samples.ts`（`createSampler()` で `public/sounds/<ゲーム名>/` の素材を読み込む。読み込めなくても合成音は鳴る）で鳴らす。**よく鳴る音・クリア・ゲームオーバー・そのゲームらしい音は使いまわさず、題材に合わせた専用の楽器・音階・フレーズ・素材で作る**（例: 五目並べは碁石と琴、つり三昧は水と鈴）。共通でよいのは `phrases.ts` の秒読み `countdown` と、できない操作の `refuse` だけ。素材は CC0 のものだけを使い（リポジトリが公開のため）、`scripts/convert-sounds.mjs` で WAV にして、出どころを `public/sounds/README.md` に書く。効果音のあるゲーム・ツールは registry で `sound: true` にすると、ヘッダーに音のオン・オフボタンが出る（タイマーのアラームは役目上、設定に関係なく鳴らす）
- プレイ回数（`playCount`）は、プレイ画面を開いたときに `_hooks/useRecordPlay` が `POST /contents/{slug}/plays` で1回数える（ゲーム・ツール共通、ログイン不要。リスタートでは数えない）
- 高さの低い画面（700px 未満。小さいスマホ・横向きのスマホ）では、`short:` バリアント（`globals.css` の `@custom-variant short`）で外枠のスコア表示を1行にし、余白を詰めて盤面を広げる。縦長の盤面でゴールなどを画面に収めたいゲームは、`short:` のときに「画面の高さから引く分」を小さくする（例: エアホッケー）
- ゲーム本体は盤面の初期配置などが乱数で決まりサーバーと一致しないため、`next/dynamic` の `ssr: false` でクライアントでだけ描画する
- ゲームのロジックは React 非依存の純粋関数（例: `game2048/logic.ts`）に分け、描画・入力はコンポーネントとフックに置く

---

## 5.2 共通構造

```text
components   → UI部品
hooks        → 共通ロジック
services     → API通信
utils        → 純粋関数
libs         → 基盤
types        → 型定義
constants    → 定数
atoms        → グローバル状態
```

---

src
│
├── app
│
│   ├── layout.tsx
│   ├── globals.css
│
│   ├── (home)
│   │   ├── page.tsx
│   │   ├── _components
│   │   ├── _types
│   │   └── _constants
│
│   ├── (list)               ← コンテンツ一覧。3つの URL で同じ作りを使うためルートグループにまとめる
│   │   ├── contents/page.tsx  ← /contents（ゲームとツールの両方。ヘッダーの検索の送り先）
│   │   ├── games/page.tsx     ← /games（ゲーム一覧）
│   │   ├── tools/page.tsx     ← /tools（ツール一覧）
│   │   ├── loading.tsx
│   │   ├── error.tsx
│   │   ├── _components      ← ContentListPage（3つの page.tsx の中身）など
│   │   ├── _utils
│   │   └── _constants
│
│   ├── contents
│   │   └── [slug]           ← コンテンツ詳細（ゲーム/ツール共通）
│   │       ├── page.tsx
│   │       ├── loading.tsx
│   │       ├── _components
│   │       ├── _hooks
│   │       ├── _utils
│   │       ├── _types
│   │       └── _constants
│   │
│   ├── profile
│   │   ├── page.tsx
│   │   ├── _components
│   │   ├── _hooks
│   │   ├── _utils
│   │   ├── _types
│   │   └── _constants
│   │
│   ├── favorites
│   │
│   ├── play
│   │   └── [slug]           ← プレイ画面（全画面。下記「プレイ画面とゲーム本体」）
│   │       ├── page.tsx
│   │       ├── _components  ← 外枠（ヘッダー・スコア表示・リザルト）
│   │       ├── _hooks       ← スコア登録・一時停止
│   │       ├── _games       ← ゲーム本体（registry.ts で slug と対応付け）
│   │       ├── _tools       ← ツール本体（registry.ts で slug と対応付け）
│   │       └── _sound       ← 効果音の共通部品（AudioContext・音のオン・オフ）
│   │           ├── registry.ts
│   │           ├── types.ts
│   │           ├── useDirectionControls.ts
│   │           ├── usePointerControls.ts
│   │           ├── useGridPointer.ts
│   │           ├── useDragDrop.ts
│   │           ├── useGridTrace.ts
│   │           ├── useGridRect.ts
│   │           ├── useSwipeTrail.ts
│   │           ├── canvasEffects.ts
│   │           ├── HoldButton.tsx
│   │           ├── playingCards.ts
│   │           ├── PlayingCard.tsx
│   │           ├── useCpuTurn.ts
│   │           ├── TurnIndicator.tsx
│   │           ├── circlePhysics.ts
│   │           ├── game2048
│   │           ├── snake
│   │           ├── breakout
│   │           ├── jewelMatch
│   │           ├── minesweeper
│   │           ├── blockDrop
│   │           ├── endlessJump
│   │           ├── blockPuzzle
│   │           ├── oneStroke
│   │           ├── starShooter
│   │           ├── solitaire
│   │           ├── reversi
│   │           ├── airHockey
│   │           ├── numberPlace
│   │           ├── maruttoMerge
│   │           ├── pinball
│   │           └── miniGolf
│   │
│   └── history
│
├── components
│   ├── ui
│   ├── layout
│   ├── common
│   └── icons
│
├── services
│
├── libs
│
├── hooks
│
├── utils
│
├── types
│
├── constants
│
├── atoms
│
└── middleware.ts

# 6. 状態管理設計

---

## 6.1 サーバー状態

初期表示はServer Component（fetch）、クライアント側での再取得・更新はTanStack Queryが担当する。詳細な使い分け基準は「7. レンダリング戦略」を参照。

### 使用技術
- Server Component（fetch） — 公開・非個人依存データの初期フェッチ
- TanStack Query — 個人依存/更新系データのクライアント管理

### 対象
- Server Component: ゲーム一覧・詳細本体・ランキングTOP100など公開データ
- TanStack Query: お気に入り・スコア登録・プロフィールなどログインユーザー個人に紐づくデータ、キャッシュ管理、再取得・Mutation制御

---

## 6.2 クライアント状態

### 使用技術
- Jotai

### 対象
- ログイン状態補助
- UI状態
- モーダル開閉
- 一時状態

---

## 6.3 設計方針

- 公開・非個人依存のデータはServer Componentで初期フェッチ（SSR/ISR）
- 個人依存・更新系のデータはTanStack Query
- UI状態はJotai
- ローカル状態はuseState

---

# 7. レンダリング戦略（SSR / CSR使い分け）

---

## 基本方針

- 使い分けの単位は「画面」ではなく「データ」。1画面の中でもSSR（Server Component）とCSR（Client Component + TanStack Query）を混在させる。
- 判断基準は次の2点。
  - **誰のためのデータか**: 公開・非個人依存のデータはSSR、ログインユーザー個人に紐づくデータはCSR
  - **鮮度要求**: 秒単位の即時性が不要ならSSR（+ISRでrevalidate）、操作直後に反映が必要ならCSR

---

## 使い分け一覧

|データ/要素|方針|理由|
|--|--|--|
|ホーム・ゲーム一覧・ツール一覧・ゲーム詳細の本体|SSR（+ISR）|公開・SEO対象、鮮度要求が低い|
|ランキングTOP100の表示|SSR（+ISR）|読み取り専用、多少の遅延は許容|
|ランキング内「自分の順位」強調表示|CSR|誰が見ているか＝クライアントの認証状態に依存|
|お気に入りボタン・現在順位（ログイン時表示）|CSR（TanStack Query）|個人依存かつ更新あり|
|ベストスコア（`hooks/useBestScore.ts`）|CSR。ログイン時はサーバー（TanStack Query）、未ログイン時はこのブラウザ（localStorage）|個人依存かつ更新あり|
|スコア登録・プロフィール編集・お気に入り一覧|CSR（TanStack Query）|書き込み・SEO無関係・認証必須|
|ゲームプレイ画面|CSR|ゲームロジック自体がクライアント側で完結|

---

## 実装上の注意

- 1画面内でSSRとCSRを混在させる場合、公開コンテンツをServer Componentとして親に置き、個人依存/更新系の部品だけをClient Componentとして切り出す（アイランド化）。
- 一覧の検索・フィルターは、ページ遷移を伴う絞り込みであればSSR（searchParams再フェッチ）でよいが、入力に応じた即時絞り込みを行うならCSRを検討する。
- Client Componentから叩くAPIはServices層 → TanStack Queryの組み合わせに統一し、Server ComponentからのfetchとServices層の重複実装を避ける。
- 開発中（`npm run dev`）は、DB や画像を変えたら再読み込みだけで確認できるよう、ISR のキャッシュ（`services/contents.ts` の `REVALIDATE_SECONDS` を 0）と画像の最適化（`next.config.ts` の `images.unoptimized`）を無効にしている。本番ビルドには影響しない。
- 公開後に画像を差し替えるときは、ブラウザや CDN のキャッシュに古い画像が残らないよう、ファイル名を変えて `thumbnail_url` も更新する。

---

# 8. API設計との関係

## 役割分担

|層|責務|
|--|--|
|services|API通信|
|hooks|データ取得・加工|
|UI|表示|

---

# 9. 設計メリット

---

## ① 可読性
- 画面ごとに構造が完結

---

## ② 保守性
- 修正範囲が局所化

---

## ③ 拡張性
- 画面追加が容易

---

## ④ チーム開発適性
- 誰でも構造が理解可能

---

# 10. 今後の拡張ポイント

- 管理画面追加
- ISR revalidate間隔のチューニング
- Edge Runtime対応
- API BFF化
- モノレポ化（将来）

---

# 11. まとめ

本アーキテクチャは以下を両立する設計である：

- 画面単位の完結性
- 再利用性
- 責務分離
- 実務レベルの拡張性

Next.jsの特性を最大限活かしつつ、  
中〜大規模開発にも耐えうる構造として設計されている。
