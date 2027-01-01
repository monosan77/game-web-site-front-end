# E2E テスト（Playwright）

実際のブラウザで画面を操作し、front-end と back-end をつないだ状態で動くことを確かめる。

## 実行のしかた

```bash
npx playwright install chromium   # 初回だけ（テスト用のブラウザを入れる）
npm run e2e                       # すべて実行
npm run e2e:ui                    # 画面を見ながら実行・デバッグする
npx playwright test e2e/play.spec.ts   # ファイルを指定して実行
```

- back-end（`../back-end` の docker compose）と front-end の開発サーバー（`npm run dev`）は、動いていなければ Playwright が自動で起動し、テストが終わったら止める。すでに動いていればそれを使い、止めない（初回の back-end 起動は Gradle のビルドで数分かかるので、先に `make up` しておくと速い）
- back-end は開発用 DB（ローカルのシードデータ入り）を使う。テストは `2048`・`snake`・`roulette` など、`R__contents.sql` で必ず入るゲーム・ツールだけを前提にし、件数やランキングの中身には頼らない
- `git push` の前に lefthook が自動で実行する（[git-hooks.md](./git-hooks.md)）
- CI（`.github/workflows/check.yml` の `e2e` ジョブ）でも PR ごとに実行する。back-end の main を隣に checkout して docker compose で立ち上げ、`npm run build` したものを本番と同じ形（`scripts/start-standalone.sh`）で動かして確かめる。失敗したときは Actions の Artifacts の `playwright-report` でスクリーンショットやトレースを見られる

## テストの範囲

| ファイル | 内容 |
|---|---|
| `e2e/home.spec.ts` | ホームの表示、カード・「もっと見る」からの移動。ヒーローのスライダー（PC の幅で深淵の墓標の1枚・点・一時停止・右に見える次のスライドで操作できること・ループすること、スマホの幅では深淵の墓標を出さず、第七採掘基地とサイトの紹介を点と横のスクロールで切り替えられること） |
| `e2e/contents.spec.ts` | 一覧のキーワード検索、切り替えたときに取得中はすぐスケルトンが出ること（一覧の取得を止めて確かめる） |
| `e2e/play.spec.ts` | 詳細画面 → プレイ画面、ツールを開く、404、ログインせずに名前を入れてランキングに登録すると順位が出て、次は名前が入った状態になること・使えない名前は登録しないこと・0点では登録欄を出さないこと |
| `e2e/abyss.spec.ts` | 深淵の墓標（開発中）の入口のページから「潜る」で全画面のゲーム画面が開くこと、ゲームの画面がスタート画面から始まり Enter で拠点に入ること、潜っている間に Esc で一時停止して設定を開けること、一時停止から確認を経て拠点に戻れること、スマホの幅では「潜る」の代わりに「PC で遊べます」の案内を出すこと |
| `e2e/account.spec.ts` | ログアウトと退会で、ホームに移ってログインしていない状態になること。退会したアカウントではログインできないこと |
| `e2e/logged-in.spec.ts` | ゲームオーバーでスコアが登録されて順位が出てマイランキングに載ること、0点はランキングに登録しないこと、お気に入りの追加と解除、プロフィールの編集 |
| `e2e/rate-limit.spec.ts` | 利用者が送った `X-Client-IP` が back-end に届かないこと、CloudFront の `CloudFront-Viewer-Address` の IP アドレスでログインの回数が数えられること（`src/proxy.ts`） |
| `e2e/all-contents.spec.ts` | **すべての**ゲーム・ツール（公開しているものと、本体のある下書き）について、プレイ画面が開けること・本体（registry）があること・操作してもエラー（例外・console.error・失敗したリクエスト）が出ないこと |
| `e2e/accessibility.spec.ts` | 種類の違う画面ごとに、PC・スマホの幅で、ユーザー補助の問題（文字の色の薄さ・見出しの順番・名前のない部品など）がないこと（axe。Lighthouse の「ユーザー補助」と同じ検査）。ログインしていない人がホームを開いても失敗する通信がないこと |
| `e2e/layout-shift.spec.ts` | プレイ画面を開いて本体があとから出たときに、先に出ていたものがずれないこと（CLS）。スクロールバーを出した状態で確かめる |

スネークで点数を決めて終わらせるときは `e2e/helpers/snake.ts` を使う（プレイ画面の Math.random を固定して餌の場所を決め、1つ食べてから壁にぶつける／何も食べずにぶつける）。

ログインが必要なテストは、`e2e/helpers/auth.ts` の `registerAndLogin(page.request, …)` で新しいユーザーを登録・ログインしてから画面を開く（`page.request` はブラウザと Cookie を共有する）。開発用の DB にはテストのたびにユーザーが増えるため、ランキングの上位に載ることには頼らず、自分の順位（マイランキング）などで確かめる。

## 新しいゲーム・ツールを足すとき

`all-contents.spec.ts` は、back-end の一覧（公開しているもの）と、`_games` / `_tools` の registry の slug（本体のあるもの）を合わせてテストする。下書きは一覧に出ないため、registry の slug から詳細を取りに行って足す。テストを書き足す必要はない。
- 本体があるのに contents に登録されていない → 失敗する
- 公開しているのに本体がない → 「準備中」で失敗する

front-end と back-end を同じ名前のブランチで作ると、front-end の PR の CI は back-end のそのブランチを立ち上げて確かめる（`.github/workflows/check.yml`）。新しいゲーム・ツールは、back-end（下書きで登録）→ front-end → back-end（公開）の順にマージする（`.claude/skills/create-game/SKILL.md`）。

ゲームごとに「操作に反応したか」までは見ていない（操作方法がゲームごとに違うため）。

## 書き方

- 要素は `getByRole`（見出し・リンク・ボタンと、その名前）で探す。クラス名や DOM の構造には頼らない
- 文言を変えたらテストも直す（文言が変わったことに気づけるようにするため、あえて文言で探している）
