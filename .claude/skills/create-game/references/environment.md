# 開発環境とコマンド

## 目次

1. 環境の前提
2. lint と型チェック
3. ロジックのテスト
4. DB 登録（マイグレーション）
5. サムネイル
6. キャッシュ

## 1. 環境の前提

作業する場所は2つある。どちらかは、作業ディレクトリと `echo $LEFTHOOK` で見分ける（クラウドは `0`）。

| | 手元（WSL のターミナル） | クラウド（Claude アプリの Code タブ） |
|---|---|---|
| リポジトリ | `~/repos/game-web-site/{front-end,back-end,doc-repo}` | 作業ディレクトリの親に、GitHub のリポジトリ名のフォルダ（`game-web-site-front-end` など）。`ls ..` で確かめる |
| back-end | Docker Compose で動いている（`make -C <back-end> ps`）。ソースはマウントされているので、再起動するだけで反映される | 毎回止まった状態から始まる。必要になったら、Docker が動いているかを確かめて（`docker info`。止まっていれば dockerd を起動する）、`make -C <back-end> up-host` をバックグラウンドで実行する（`make up` はクラウドでは使えない。doc-repo の 05-workflow/workflow.md） |
| front-end の dev サーバー | ユーザーが自分のターミナルで動かしている。こちらからは起動・停止しない | 必要なら自分で起動する（`npm run dev` をバックグラウンドで）。終わったら止める |
| ブラウザでの確認 | ユーザーが `http://localhost:3000` で遊ぶ（画像・GIF は頼まれたときだけ撮る） | ユーザーは遊べない（クラウドで起動した画面は、スマホから開けない）。マージの前に、端末サイズごとの画像・GIF を撮って見てもらう（`preview.md`）。手触りは本番の下書きで確かめてもらう（SKILL.md「ブランチとマージの順番」） |
| PR | `gh` がない。push して `https://github.com/monosan77/<リポジトリ>/pull/new/<ブランチ>` を渡し、作ってもらう | `gh api` で自分で作る（SKILL.md「PR の作り方と、確認をお願いするときの URL」） |
| push の前のチェック | lefthook が lint・型チェック・整形・ビルド・E2E を実行する | lefthook は止めている（`LEFTHOOK=0`）。下の「2. lint と型チェック」を自分で実行する |

以下、`<front-end>` `<back-end>` はそれぞれのリポジトリのフォルダを指す。

## 2. lint と型チェック

front-end のフォルダで実行する。

```bash
npm run lint && npm run typecheck && npm run format:check
```

整形で落ちたら `npm run format` で直す。

## 3. ロジックのテスト

テストの仕組みはプロジェクトにない（`AGENTS.md`）。`logic.ts` をスクラッチパッド（クラウドでは `/tmp` の下でよい）にコピーし、Node の型除去機能で実行する。

1. `logic.ts`（と、それが import するファイル）をコピーし、`@/` の import を書き換える
   - 型だけの import（`Direction` など）は型定義に置き換える
   - 同じゲーム内のファイルは `./xxx.ts` に置き換える
2. `test.ts` に `assert(条件, 説明)` を並べたスクリプトを書く。乱数は `() => 0` などを渡して固定する
3. 実行: `node --experimental-strip-types test.ts 2>&1 | grep -E "^(ok|FAIL)"`

例:

```bash
S="<スクラッチパッド>/<ゲーム名>"; SRC="<front-end>/src/app/play/[slug]/_games/<ゲーム名>"
mkdir -p "$S"
sed -e 's|import type { Direction } from "@/app/play/\[slug\]/_games/types";|type Direction = "up" \| "down" \| "left" \| "right";|' \
    -e 's|"@/app/play/\[slug\]/_games/<ゲーム名>/\([a-z]*\)"|"./\1.ts"|' "$SRC/logic.ts" > "$S/logic.ts"
```

テストする観点の例: 境界（壁・盤面の端）、終了判定、得点、乱数で置く物が既存の物と重ならないこと、ステージの切り替え、ID の重複がないこと。
ステージや障害物の配置は、文字（`#` と `.`）で描き出して目で確認すると、非対称やずれに気づける。

## 4. DB 登録（マイグレーション）

ゲーム・ツールのデータは `back-end/src/main/resources/db/migration/R__contents.sql` の1ファイルにまとめている（Flyway の繰り返し実行マイグレーション。中身が変わると次の起動で1回実行される。本番も同じ）。新しいバージョンのマイグレーション（V__）は作らない。

- **足す**: 「ゲーム・ツール」の `VALUES` に1行足す（ゲームはゲームの最後、ツールはツールの最後）。形は次のとおり。文字列の中の `'` は `''` と書く

  ```sql
      -- <タイトル>
      ('<puzzle / action / tool>', '<slug>', '<GAME / TOOL>', '<タイトル>', '<説明文（1〜2文）>',
       '<遊び方・使い方（改行を含むプレーンテキスト。ゲームは最後に「【操作】PC: … / スマホ: …」）>',
       '/images/<games または tools>/<名前>/main.png', <スコアの上限（ゲーム）/ NULL（ツール）>, false),  -- max_score: <上限の根拠>
  ```

  最後の3つは、サムネイルの URL（Playwright で撮って front-end の PR に入れる画像のパス。`preview.md`「4. サムネイル」）と、スコアの上限（`max_score`）と、公開するかどうか（新しく足すときは `false`＝下書き。本番で確かめてから `true` にする）。上限の決め方と公開の流れは SKILL.md「5. DB に登録する」

  タグを付けるときは「タグの付け方」の `VALUES` に `('<slug>', '<タグの slug>'),` を足す。新しいタグは「タグ」の `VALUES` に足す
- **直す**（説明・遊び方・サムネイル）: その行を書き換える。中身が変わった行だけ `updated_at` が更新される
- **消す**: 行を消すだけでは DB から消えない。参照している行（スコア・お気に入り・プレイ履歴・おすすめ・タグ）を先に消す DELETE を書き足す
- 既存のタグ: `number`（数字）、`beginner`（初心者向け）、`reflex`（反射神経）、`daily`（日常で使える。ツールに付けている）
- 開発用 DB で下書きの見え方を確かめるとき: 行を `false` にして再起動すると、一覧に出なくなる（詳細には下書きの印を出さない。URL を直接開けば見られる）
- テーブルの形を変えるときだけ、新しいバージョンのマイグレーションを作る。**番号は今ある最後の番号の次**（2026-12-06 時点で V61 まで使用済み。2026-10-31 にコンテンツ用の V12〜V59 を R__contents.sql にまとめて消したため、V12〜V59 は欠番。開発用 DB は適用済みなので、それより小さい番号は使えない。消したファイルの記録は `application-local.yml` の `ignore-migration-patterns: "*:missing"` で無視している）
- 開発用シード（`db/seed/local/R__seed_local_contents.sql`）は、今はサンプルを片付ける SQL だけになっている（サンプルのゲーム・ツール・ダミーユーザーは入れない）。ファイルを消すと、適用済みの記録と合わずに起動が失敗するので消さない

再起動と確認（手元では back-end は動いているので restart。クラウドでは、動いている `make up-host` を止めてから、もう一度バックグラウンドで起動する）:

```bash
make -C <back-end> restart   # クラウドでは make -C <back-end> up-host（バックグラウンドで）
for i in $(seq 1 60); do r=$(curl -s --max-time 3 http://localhost:8080/api/v1/contents/<slug> | grep -o '"slug":"<slug>"[^,]*,"type":"[^"]*","title":"[^"]*"'); if [ -n "$r" ]; then echo "$r"; break; fi; sleep 5; done
curl -s -o /dev/null -w "play page: %{http_code}\n" --max-time 60 http://localhost:3000/play/<slug>   # front-end の dev サーバーが動いているとき
```

適用状況は `docker compose exec -T db psql -U backend -d backend -c "select version, description, success from flyway_schema_history order by installed_rank desc limit 5;"` で確認できる（back-end のフォルダで実行）。

## 5. サムネイル

- 新しいゲーム・ツールは、Playwright で撮った候補の1つ目を置く（`preview.md`「4. サムネイル」）。ユーザーが自分で撮るときは、ユーザーが `public/images/games/<名前>/main.png`（ツールは `public/images/tools/<名前>/main.png`）に置く。フォルダ名は slug のこともあれば camelCase（`blockDrop`・`charCounter`）のこともあるので、置かれたパスをそのまま使う。パスを言われなかったら `find public/images -newer <前回の画像> -type f` で探す
- Read ツールで画像を見て、内容（写っている計算や値が正しいか）とサイズ（`file` コマンド）を確認する。カードは 3:2 で `object-cover` なので、比率が違うと端が切れることを、どこが切れるかと一緒に伝える
- `R__contents.sql` のその行の `thumbnail_url`（最後から3番目の値。そのあとはスコアの上限と、公開するかどうか）を `'/images/<games または tools>/<名前>/main.png'` に書き換え、再起動して API で確認する
- 画像の配信確認: `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/images/<games または tools>/<名前>/main.png`

## 6. キャッシュ

- 開発中（`npm run dev`）は、API レスポンスの ISR キャッシュ（`services/contents.ts` の `REVALIDATE_SECONDS`）と画像の最適化（`next.config.ts` の `images.unoptimized`）を無効にしている。DB や画像を変えたら、ブラウザの再読み込みで反映される
- それでも古い表示が残るときは、ブラウザの Router Cache なので、強制再読み込み（`Ctrl + Shift + R`）を案内する
- 本番では、一覧・詳細は1時間キャッシュされる。公開後に画像を差し替えるときはファイル名を変える
