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
| `e2e/contents.spec.ts` | 一覧のキーワード検索 |
| `e2e/play.spec.ts` | 詳細画面 → プレイ画面、ツールを開く、404 |

ログインが必要な流れ（スコア登録・お気に入り・プロフィール）はまだない。

## 書き方

- 要素は `getByRole`（見出し・リンク・ボタンと、その名前）で探す。クラス名や DOM の構造には頼らない
- 文言を変えたらテストも直す（文言が変わったことに気づけるようにするため、あえて文言で探している）
