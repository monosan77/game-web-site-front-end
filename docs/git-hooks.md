# Git のフック（lefthook）

`git push` の前に、次のチェックを上から順に自動で実行する。どれかが失敗したら push しない。

| 順番 | チェック | コマンド |
|---|---|---|
| 1 | lint・型チェック・フォーマット（並列） | `npm run lint` / `npm run typecheck` / `npm run format:check` |
| 2 | back-end の起動 | `sh scripts/ensure-backend.sh`（動いていなければ `make -C ../back-end up` して、応答するまで待つ） |
| 3 | ビルド | `npm run build` |
| 4 | E2E テスト | `npm run e2e` |

設定は `lefthook.yml`。`npm install` すると自動でフックが設定される（されていなければ `npx lefthook install`）。

## よくあること

- **フォーマットで落ちた**: `npm run format` で整形してコミットし直す
- **ビルドで落ちた（ECONNREFUSED 127.0.0.1:8080）**: back-end が起動していない。`make -C ../back-end logs` で原因を見る
- **一時的にチェックを飛ばして push したい**: `git push --no-verify`（CI では同じチェックが動く）
- **クラウド（Claude アプリの Code タブ）では止めている**: クラウド環境の環境変数に `LEFTHOOK=0` を入れている（lefthook はこの値で何もしなくなる）。back-end の起動・ビルド・E2E がクラウドでは動かないか、とても時間がかかるため。push の前に lint・型チェック・フォーマットだけを手で実行し、残りは PR の CI に任せる
- **手で実行したい**: `npx lefthook run pre-push --force`（`--force` がないと、push するコミットがないときに「no matching push files」ですべて飛ばされる）

## 補足

- back-end は、フックで起動した場合も push 後に動いたまま残る（次回の push や開発でそのまま使えるように）。止めるときは `make -C ../back-end down`
- CI（`.github/workflows/check.yml`）でも同じチェック（lint・型チェック・フォーマット・ビルド・E2E）を実行している。フックを飛ばしても CI で止まる
