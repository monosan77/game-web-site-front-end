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
| `e2e/home.spec.ts` | ホームの表示、カード・「もっと見る」からの移動 |
| `e2e/contents.spec.ts` | 一覧のキーワード検索、切り替えたときに取得中はすぐスケルトンが出ること（一覧の取得を止めて確かめる） |
| `e2e/play.spec.ts` | 詳細画面 → プレイ画面、ツールを開く、404 |
| `e2e/account.spec.ts` | ログアウトと退会で、ホームに移ってログインしていない状態になること。退会したアカウントではログインできないこと（ログインが必要な画面の E2E の例: `page.request` で登録・ログインしてから画面を開く） |
| `e2e/rate-limit.spec.ts` | 利用者が送った `X-Client-IP` が back-end に届かないこと、CloudFront の `CloudFront-Viewer-Address` の IP アドレスでログインの回数が数えられること（`src/proxy.ts`） |
| `e2e/all-contents.spec.ts` | back-end に登録された**すべての**ゲーム・ツールについて、プレイ画面が開けること・本体（registry）があること・操作してもエラー（例外・console.error・失敗したリクエスト）が出ないこと |

ログインが必要な流れは、ログアウトと退会（`account.spec.ts`）だけ。スコア登録・お気に入り・プロフィールの編集はまだない。

## 新しいゲーム・ツールを足すとき

`all-contents.spec.ts` は back-end の API から一覧を取ってテストするため、contents に登録すれば自動で対象になる。
front-end と back-end を同じ名前のブランチで作ると、front-end の PR の CI は back-end のそのブランチを立ち上げて確かめる（`.github/workflows/check.yml`）。マージは front-end → back-end の順（`.claude/skills/create-game/SKILL.md`）。

ゲームごとに「操作に反応したか」までは見ていない（操作方法がゲームごとに違うため）。

## 書き方

- 要素は `getByRole`（見出し・リンク・ボタンと、その名前）で探す。クラス名や DOM の構造には頼らない
- 文言を変えたらテストも直す（文言が変わったことに気づけるようにするため、あえて文言で探している）
