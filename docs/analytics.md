# アクセス解析（Google アナリティクス 4）

ピコプラの利用状況を Google アナリティクス 4（GA4）で計測する仕組みの、仕様と設計をまとめる。

- **仕様**（何を・いつ・どんな値で送るか）は「2. 仕様」
- **設計**（どのファイルが何をして、なぜこの作りなのか）は「3. 設計」
- **イベントを足すとき**の手順は「5. イベントを追加・変更するとき」

## 1. 目的と方針

| 目的 | 見るもの |
|---|---|
| どのゲーム・ツールが遊ばれているか | `play_content`・`game_over` |
| ログインしていない人が、どれだけランキングに登録しているか | `game_over`（`logged_in: false`）と `guest_score_submit` |
| 検索から何を探しに来ているか | `search`・`view_search_results`（GA4 の自動計測） |
| 登録・ログインにつながっているか | `sign_up`・`login` |
| 表示が遅いページがないか | `web_vitals` |
| どこから来て、どのページを見ているか | `page_view`（GA4 の自動計測）と、GA4 の流入元のレポート |

方針:

- **本番のドメイン（`pikopla.com`）で開いたときだけ計測する。** 手元の開発・CI の E2E・ほかのドメインからのアクセスでデータを汚さない
- **個人を特定できる情報は送らない。** メールアドレス・ニックネーム・ユーザー ID などは送らない（GA4 の規約でも禁止されている）。ログインしているかどうか（`logged_in`）程度にとどめる
- **イベントの名前と項目は型で決める**（`lib/analytics.ts` の `AnalyticsEvents`）。決めていないイベントは送れない
- GA4 に推奨イベント（`search`・`login`・`sign_up` など）があるものは、その名前と項目名に合わせる。GA4 の標準のレポートでそのまま使えるため

## 2. 仕様

### 2.1 計測する条件

| 開いた場所 | 計測するか |
|---|---|
| `https://pikopla.com`（本番） | する |
| `http://localhost:3000` など（開発・E2E・CI） | しない（GA4 のスクリプトも読み込まない） |
| それ以外のドメイン | しない |

| 本番でも、計測から外したブラウザ（下の「自分のアクセスを外す」） | しない |

**自分のアクセスを外す**: 運営者が動作の確認で開いた分が混ざらないよう、ブラウザごとに計測から外せる。

- `https://pikopla.com/?ga=off` を1回開くと、そのブラウザは次から GA4 に何も送らない（スクリプトも読み込まない）。`?ga=on` で戻る。どちらも画面の下に知らせが出る
- エージェント（Claude）がユーザーに渡す本番の URL には、いつも `?ga=off` を付ける。X・YouTube の投稿など、利用者が開く URL には付けない（来てくれた人まで外れるため）
- スマホ・PC・ブラウザごとに1回ずつ開く。シークレットウィンドウ・SNS のアプリの中のブラウザには効かない
- 印は `localStorage` の `playhub:analytics-off`。サイトのデータを消したときや、iPhone の Safari でしばらく開かなかったときは消えるので、もう一度 `?ga=off` を開く
- 外す前に送った分は、GA4 から消えない。サイトの中のプレイ回数（`playCount`）は GA4 と別なので、外しても数える

判定は `window.location.hostname` が `constants/site.ts` の `SITE_URL` のホスト名と同じかどうか。`www.pikopla.com` などを使い始めたら、判定も見直す。

一般公開する前（Basic 認証の間）も本番のドメインなので計測される。この間のデータは、運営者自身のアクセス。

### 2.2 自前で送るイベント

すべて `lib/analytics.ts` の `trackEvent` で送る。

| イベント名 | いつ送るか | 項目 | 送っている場所 |
|---|---|---|---|
| `play_content` | ゲーム・ツールのプレイ画面を開いたとき。**1回の表示で1回だけ**（ゲームのリスタートでは送らない）。本体のない「準備中」のコンテンツでは送らない | `content_slug`（例: `2048`）、`content_type`（`GAME` / `TOOL`） | `app/play/[slug]/_hooks/useRecordPlay.ts`（プレイ回数の API と同じタイミング）。深淵の墓標（`abyss`）は `app/abyss/_game/AbyssGame.tsx` |
| `game_over` | ゲームが終わったとき（リスタートして遊んだ回もそのたびに送る） | `content_slug`、`score`（最終スコア・数値）、`logged_in`（ログインしているか・真偽値） | `app/play/[slug]/_components/GamePlayView.tsx` の `handleGameOver` |
| `abyss_dive` | 深淵の墓標で、拠点から潜り始めたとき（そのたびに送る） | `start_floor`（始めた階・数値）、`run_number`（そのブラウザで何回目か・数値） | `app/abyss/_game/AbyssGame.tsx`（`engine.ts` の `onDive`） |
| `abyss_run_end` | 深淵の墓標で、1回の探索が終わったとき。潜ったままページを閉じた回は送らない | `result`（`return` 生還 / `death` 力尽きた / `abandon` 途中でやめた）、`floor`（終わった階・数値） | `app/abyss/_game/AbyssGame.tsx`（`engine.ts` の `onRunEnd`） |
| `guest_score_submit` | ログインせずに名前を入れてランキングに登録できたとき | `content_slug`、`score`（登録したスコア・数値） | `app/play/[slug]/_components/GamePlayView.tsx` の `handleGuestSubmit` |
| `share_result` | リザルトで、結果を共有したとき。端末の共有の画面を閉じただけのときは送らない。X は投稿画面を開いたときに送る（投稿したかは分からない） | `content_slug`、`method`（`native` 端末の共有の画面 / `x` / `copy`） | `app/play/[slug]/_components/ShareResult.tsx` |
| `select_next_game` | リザルトの「次に遊ぶゲーム」を押したとき | `content_slug`（遊び終わったゲーム）、`next_slug`（選んだゲーム） | `app/play/[slug]/_components/NextGames.tsx` |
| `search` | **一覧の**検索欄で検索したとき（ヘッダーの検索欄では送らない。2.3 の `view_search_results` を参照）。Enter を押したとき、または入力が 400ms 止まって自動で検索したとき。検索語を消したときは送らない | `search_term`（検索語） | `app/(list)/_components/ContentSearchForm.tsx` の `search` |
| `sign_up` | メールアドレスでの新規登録に成功したとき | `method`（`email`） | `components/auth/RegisterForm.tsx` |
| `login` | メールアドレスでのログインに成功したとき | `method`（`email`） | `components/auth/LoginForm.tsx` |
| `add_favorite` | お気に入りへの追加に成功したとき（解除では送らない） | `content_id`（コンテンツの UUID） | `hooks/useFavorites.ts` の `useToggleFavorite` |
| `web_vitals` | 表示速度の値が確定したとき（下の表） | `metric_name`、`value`、`metric_id`、`metric_rating` | `components/providers/Analytics.tsx` |

`web_vitals` の項目:

| 項目 | 内容 |
|---|---|
| `metric_name` | `LCP` / `CLS` / `INP` / `FCP` / `TTFB` |
| `value` | 値（ミリ秒。CLS は小数のため 1000 倍した整数） |
| `metric_id` | その値の ID（同じページ表示の中で一意） |
| `metric_rating` | `good` / `needs-improvement` / `poor`（Google の基準での評価） |

`FCP`・`TTFB` はページを開いてすぐ、`LCP`・`CLS`・`INP` は操作したときやページを離れる（タブを隠す）ときに送られる。

共有した URL には `utm_source=result_share`・`utm_medium=social` を付けている（`app/play/[slug]/_utils/shareResult.ts`）。共有から来た人は、GA4 の流入元のレポートで見られる。

**注意（検索語）**: 入力が 400ms 止まると自動で検索するため、`search_term` には入力途中の言葉（「スネ」など）が少し混ざることがある。

### 2.3 GA4 が自動で送るイベント

GA4 の設定（`config`）と「拡張計測機能」で、次が自動で送られる。コードは書いていない。

| イベント名 | 内容 |
|---|---|
| `page_view` | ページを開いたとき。**画面の切り替え（Next.js のクライアント側の移動）でも、ブラウザの履歴の変化で送られる** |
| `view_search_results` | URL に検索用のパラメータ（`keyword` など）があるページを開いたとき。**ヘッダー・一覧のどちらの検索欄からの検索でも送られる**（一覧の検索も URL に `keyword` が付くため）。ヘッダーの検索欄（PC のヘッダー・スマホのメニュー）は一覧に移るだけのフォームで `search` は送らないため、**すべての検索を数えるならこちらを見る** |
| `scroll` | ページの下の方（90%）までスクロールしたとき |
| `click` | 外部サイトへのリンクを押したとき |
| `form_start` / `form_submit` | フォームへの入力を始めたとき・送信したとき |
| `session_start` / `first_visit` / `user_engagement` | GA4 の標準 |

### 2.4 計測していないもの

| もの | 理由 |
|---|---|
| Google アカウントでのログイン・登録 | Google の画面を経由して戻ってくるため、成功したことを画面で受け取っていない。必要になったら、戻ってきたときの URL などで判定する |
| お気に入りの解除 | 今は使い道がないため |
| ツールの中の操作（ルーレットを回したなど） | 今は使い道がないため |
| ログインしたユーザーのスコアの登録（ランキング）の結果 | ゲームが終わると必ず登録するため、`game_over` で足りる |

### 2.5 GA4 の管理画面の設定

| 設定 | 値 | 理由 |
|---|---|---|
| 測定 ID | `G-ZHWZPFG4NQ`（`constants/site.ts` の `GA_MEASUREMENT_ID`） | ページに書き込まれ誰でも見られる値で、秘密ではない |
| 拡張計測機能 | オン（「ブラウザの履歴イベントに基づくページの変更」も含む） | 画面の切り替えの `page_view` をこれで数えているため、**オフにしない** |
| 拡張計測機能の「サイト内検索」の検索パラメータ | `keyword` が含まれていること（初期設定の `q,s,search,query,keyword` に含まれる） | 検索語のパラメータ名が `keyword` のため（`constants/routes.ts` の `SEARCH_QUERY_NAME`） |
| イベントデータの保持 | 14 か月 | 前の年と比べられるように |
| Google シグナル | オフ | オンにすると集める情報が増え、プライバシーポリシーの追記が必要になる |
| カスタム ディメンション（範囲: イベント） | `content_slug`・`content_type`・`metric_name`・`metric_rating`・`result`・`floor`・`run_number`・`method`・`next_slug` | 登録しないと、項目がレポートに出ない。`floor`・`run_number` は数値だが、「どの階で何回終わったか」のように値ごとに分けて数えたいので、カスタム指標（合計する数値）ではなくこちらに登録する |

## 3. 設計

### 3.1 構成

```mermaid
flowchart LR
    subgraph Browser["ブラウザ"]
        Layout["app/layout.tsx"]
        Analytics["components/providers/Analytics.tsx<br/>・gtag.js の読み込み<br/>・表示速度の送信"]
        Lib["lib/analytics.ts<br/>・isAnalyticsEnabled（ドメインの判定）<br/>・ensureGtag（gtag の準備）<br/>・trackEvent（イベントの送信）"]
        Callers["各画面<br/>useRecordPlay / GamePlayView /<br/>ContentSearchForm / LoginForm /<br/>RegisterForm / useToggleFavorite"]
        DataLayer[("window.dataLayer<br/>（命令の順番待ちの列）")]
        Gtag["gtag.js<br/>（Google のスクリプト）"]
    end
    GA["Google アナリティクス 4"]

    Layout --> Analytics
    Analytics --> Lib
    Callers -- "trackEvent()" --> Lib
    Lib -- "gtag('js' / 'config' / 'event')" --> DataLayer
    Analytics -- "next/script で読み込み" --> Gtag
    Gtag -- "列の命令を順に処理" --> DataLayer
    Gtag -- "/g/collect" --> GA
```

| ファイル | 役割 |
|---|---|
| `constants/site.ts` | 測定 ID（`GA_MEASUREMENT_ID`）と本番の URL（`SITE_URL`） |
| `lib/analytics.ts` | ドメインの判定、gtag の準備、イベントの送信。送れるイベントの型（`AnalyticsEvents`） |
| `components/providers/Analytics.tsx` | gtag.js の読み込み（本番のドメインのときだけ）と、表示速度の送信。ルートレイアウトに1つだけ置く |

### 3.2 ページを開いたとき

ポイントは、**イベントを送る前に、必ず gtag の準備（`js`・`config`）を列に積むこと**。gtag.js はあとから読み込まれるが、読み込まれた時点で列の命令を順に処理するため、ページを開いた直後のイベントも取りこぼさない（Google の標準の設置コードと同じ仕組み）。

```mermaid
sequenceDiagram
    autonumber
    participant B as ブラウザ
    participant N as Next.js サーバー
    participant P as 画面（例: プレイ画面）
    participant L as lib/analytics.ts
    participant D as window.dataLayer
    participant A as Analytics.tsx
    participant G as gtag.js
    participant GA as GA4

    B->>N: GET /play/2048
    N-->>B: HTML（GA4 のスクリプトは含まない）
    Note over B: ハイドレーション（画面が動き出す）
    P->>L: trackEvent("play_content", …)（useRecordPlay の effect）
    L->>L: isAnalyticsEnabled()（ドメインが pikopla.com か）
    alt 本番のドメインでない
        L-->>P: 何もしない
    else 本番のドメイン
        L->>D: gtag("js") / gtag("config", 測定 ID)（初回だけ）
        L->>D: gtag("event", "play_content", …)
    end
    A->>L: initAnalytics()（準備済みなら何もしない）
    A->>G: <Script src="gtag.js"> を読み込む（本番のドメインのときだけ）
    G->>D: 積まれた命令を順に処理
    G->>GA: page_view（config で自動）
    G->>GA: play_content
    Note over B,GA: 以降のイベントは、gtag.js が読み込み済みならすぐ送られる
```

### 3.3 画面を切り替えたとき

Next.js のクライアント側の移動（`<Link>` や `router.push`）では、ページ全体は読み直さない。GA4 の「拡張計測機能」が、ブラウザの履歴の変化（`history.pushState` など）を見て `page_view` を送る。自前のコードはない。

```mermaid
sequenceDiagram
    autonumber
    participant U as 利用者
    participant R as Next.js のルーター
    participant H as ブラウザの履歴
    participant G as gtag.js（拡張計測機能）
    participant GA as GA4

    U->>R: リンクを押す（例: /games）
    R->>H: history.pushState
    H-->>G: 履歴の変化を通知
    G->>GA: page_view（新しい URL・タイトル）
```

### 3.4 表示速度（Core Web Vitals）

Next.js の `useReportWebVitals` で受け取り、`web_vitals` イベントとして送る。受け取る関数（`reportWebVitals`）は**部品の外で1回だけ作る**。部品の中で作ると、描き直すたびに別の関数として登録され、同じ値が何度も送られる（実際に起きた）。

### 3.5 本番のドメインかどうかの判定

サーバーではドメインが分からないため、判定はブラウザで行う。`Analytics.tsx` は `useSyncExternalStore` の「サーバーでの値」を `false` にして、サーバーとブラウザで最初の表示を一致させ（ハイドレーションのエラーを避け）、そのあとブラウザでの値（`true` / `false`）に切り替える。

### 3.6 設計の判断の記録

| 判断 | 理由 |
|---|---|
| Next.js 公式の `@next/third-parties` の `GoogleAnalytics` を使わず、gtag の準備を自前で行う | `GoogleAnalytics` は、ページの表示のあとで gtag を準備する。そのため、表示と同時に起きるイベント（`play_content`）が、準備の前に送られて捨てられた。自前の準備なら、イベントの前に必ず準備できる |
| ページビューは自前で送らない | 拡張計測機能で数えられる。自前でも送ると二重になる |
| 計測は本番のドメインだけ | 開発・E2E・CI のアクセスが混ざると、数字が信用できなくなる。環境変数ではなくドメインで判定するのは、CI のビルドも本番と同じ設定で作るため（ビルドの設定では区別できない） |
| `add_favorite` は slug ではなく UUID を送る | お気に入りの部品が UUID しか持っていないため。レポートで見るときはコンテンツの一覧と突き合わせる。必要になったら slug を渡すように変える |

## 4. テスト

`e2e/analytics.spec.ts`:

| テスト | 確かめること |
|---|---|
| 手元のドメインでは、Google アナリティクスを読み込まない | `localhost` で開いたとき、googletagmanager.com・google-analytics.com へのリクエストが1件もない |
| 本番のドメインで開いたとき、ページビューとページを開いた直後のイベントが送られる | `page_view` と `play_content` が、正しい測定 ID で送られる（3.6 の取りこぼしが起きていないこと） |
| 深淵の墓標で、開いた・潜った・途中でやめたことが送られる | `play_content`・`abyss_dive`・`abyss_run_end` と、その項目 |
| `?ga=off` で開いたブラウザは、次から何も送らず、`?ga=on` で元に戻る | 外したあと、Google へのリクエストが1件もない |

仕組み:

- ブラウザに `pikopla.com` をテスト用のサーバー（`localhost:3000`）だと思わせて開く（Chromium の `--host-resolver-rules`）。`127.0.0.1` と書くと、サーバーが IPv6 の `::1` だけで待ち受けている環境（GitHub の CI）でつながらない（実際に CI で失敗した）
- GA4 への送信（`/g/collect`）は、実際には送らず **204 で成功したことにして** 中身だけを見る。失敗させる（abort）と gtag.js が送り直すため、同じイベントが2回に見える
- 開発サーバーは、`localhost` 以外のドメインからの開発用ファイルの読み込みを止めるため、`next.config.ts` の `allowedDevOrigins` で `pikopla.com` を許可している（開発サーバーでだけ効く）

## 5. イベントを追加・変更するとき

1. **送る理由を決める。** 何を知りたいのか（どのレポートで何を見るのか）が言えないイベントは足さない
2. **個人を特定できる情報を入れない。** メールアドレス・ニックネーム・ユーザー ID・自由入力の文章などは送らない
3. **GA4 の推奨イベントを探す。** 当てはまるものがあれば、その名前と項目名を使う（例: `share`・`select_content`・`tutorial_begin`）
4. **`lib/analytics.ts` の `AnalyticsEvents` に型を足す**（イベント名・項目名・項目の型）
5. **送る場所で `trackEvent` を呼ぶ。** 送る回数（1回だけか、毎回か）に注意する。React の effect で送るときは、開発時の StrictMode で2回走っても1回になるようにする（`useRecordPlay` の `recordedRef` を参照）
6. **このドキュメントの「2. 仕様」を更新する**
7. **プライバシーポリシー（`app/(legal)/privacy`）を確かめる。** 今の記載（閲覧したページ・端末の情報・おおよその地域）の範囲を超える情報を送るなら追記する
8. **GA4 の管理画面で、新しい項目をカスタム ディメンション（値ごとに分けて見るなら数値でもこちら。合計して見る数値だけカスタム指標）に登録する**
9. 送られることを確かめる（下の「6. 確かめ方」）。ページを開いた直後に送るイベントなら、E2E（`e2e/analytics.spec.ts`）にも足す

## 6. 確かめ方

### 本番で

- **リアルタイム**: GA4 の「レポート」→「リアルタイム」に、自分のアクセスとイベントが出る（数十秒で反映）
- **DebugView**: Chrome 拡張「Google Analytics Debugger」を入れて開くと、「管理」→「DebugView」でイベントと項目を1件ずつ見られる
- **ブラウザの DevTools**: Network タブで `collect` と絞り込むと、送信が見える。イベント名は `en=`、項目は `ep.`（文字列）・`epn.`（数値）で始まる

### 手元で

手元（`localhost`）では計測しないため、E2E と同じく `pikopla.com` を手元のサーバーに向けて開く。

```js
// Playwright の例: 本番ビルドを 3100 番で動かしているとき
const browser = await chromium.launch({ args: ["--host-resolver-rules=MAP pikopla.com localhost:3100"] });
```

GA4 に実際に送らないよう、`/g/collect` は `route.fulfill({ status: 204 })` で止める。

## 7. 困ったとき

| 症状 | 確かめること |
|---|---|
| リアルタイムに何も出ない | 本番のドメインで開いているか。`?ga=off` で外したブラウザではないか。広告ブロッカーが GA4 を止めていないか。DevTools で `gtag/js` が読み込まれているか |
| ページを開いた直後のイベントだけ出ない | `trackEvent` を経由せずに `window.gtag` を直接呼んでいないか（準備の前に呼ぶと捨てられる） |
| 同じイベントが2回出る | effect が2回走っていないか。表示速度なら、受け取る関数を部品の中で作っていないか |
| 画面を切り替えたときの `page_view` が出ない | GA4 の拡張計測機能の「ブラウザの履歴イベントに基づくページの変更」がオンか |
| 項目（どのゲームか など）がレポートに出ない | カスタム ディメンションに登録したか。登録より前のデータには出ない |
