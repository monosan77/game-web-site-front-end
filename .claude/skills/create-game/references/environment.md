# 開発環境とコマンド

## 目次

1. 環境の前提
2. lint と型チェック
3. ロジックのテスト
4. DB 登録（マイグレーション）
5. サムネイル
6. キャッシュ

## 1. 環境の前提

- リポジトリは WSL（Ubuntu）上にある: `~/repos/game-web-site/{front-end,back-end,doc-repo}`。Windows からは `\\wsl.localhost\Ubuntu\home\monosan77\repos\game-web-site\...` で見える
- Windows 側の `npm` / `npx` は UNC パスで動かない（`ERR_INVALID_URL`）。Node のスクリプトは `node` で直接起動する
- WSL 側の Node は linuxbrew にあり、対話シェル（`bash -ic`）でだけ PATH が通る
- バックエンドは Docker Compose（`back-end/Makefile`）で動いている。ソースはマウントされているので、再起動するだけで反映される
- front-end の dev サーバーはユーザーが WSL のターミナルで動かしている。こちらからは起動・停止しない

## 2. lint と型チェック

PowerShell ツールで実行する（動作確認済み）:

```powershell
Set-Location '\\wsl.localhost\Ubuntu\home\monosan77\repos\game-web-site\front-end'; node node_modules/eslint/bin/eslint.js 2>&1 | Select-Object -Last 30; "--- tsc"; node node_modules/typescript/bin/tsc --noEmit 2>&1 | Select-Object -Last 20
```

何も出力されなければ、エラー・警告なし。

## 3. ロジックのテスト

テストの仕組みはプロジェクトにない（`AGENTS.md`）。`logic.ts` をスクラッチパッドにコピーし、Node の型除去機能で実行する。

1. `logic.ts`（と、それが import するファイル）をスクラッチパッドにコピーし、`@/` の import を書き換える
   - 型だけの import（`Direction` など）は型定義に置き換える
   - 同じゲーム内のファイルは `./xxx.ts` に置き換える
2. `test.ts` に `assert(条件, 説明)` を並べたスクリプトを書く。乱数は `() => 0` などを渡して固定する
3. 実行: `node --experimental-strip-types test.ts 2>&1 | grep -E "^(ok|FAIL)"`

例（Bash ツール）:

```bash
S="<スクラッチパッド>/<ゲーム名>"; SRC="//wsl.localhost/Ubuntu/home/monosan77/repos/game-web-site/front-end/src/app/play/[slug]/_games/<ゲーム名>"
mkdir -p "$S"
sed -e 's|import type { Direction } from "@/app/play/\[slug\]/_games/types";|type Direction = "up" \| "down" \| "left" \| "right";|' \
    -e 's|"@/app/play/\[slug\]/_games/<ゲーム名>/\([a-z]*\)"|"./\1.ts"|' "$SRC/logic.ts" > "$S/logic.ts"
```

テストする観点の例: 境界（壁・盤面の端）、終了判定、得点、乱数で置く物が既存の物と重ならないこと、ステージの切り替え、ID の重複がないこと。
ステージや障害物の配置は、文字（`#` と `.`）で描き出して目で確認すると、非対称やずれに気づける。

## 4. DB 登録（マイグレーション）

置き場所: `back-end/src/main/resources/db/migration/`。次のバージョン番号は `ls` で最新を確かめる（`ls` の並びは文字列順なので `V9` が `V15` より後に見える点に注意）。

コンテンツ登録のひな形:

```sql
-- ゲーム「<タイトル>」のコンテンツ。ゲーム本体は front-end の app/play/[slug]/_games に slug で登録されている
-- （ツールなら type を 'TOOL'、カテゴリを 'tool'、コメントの _games を _tools にする）
INSERT INTO contents (category_id, slug, type, title, description, how_to_play, thumbnail_url)
SELECT c.id, '<slug>', 'GAME', '<タイトル>', '<説明文（1〜2文）>',
       '<遊び方・使い方（改行を含むプレーンテキスト。ゲームは最後に「【操作】PC: … / スマホ: …」）>',
       NULL
FROM categories c
WHERE c.slug = '<puzzle / action / tool>'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO tags (slug, name) VALUES
    ('<tag-slug>', '<タグ名>')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO content_tags (content_id, tag_id)
SELECT ct.id, t.id
FROM contents ct
JOIN tags t ON t.slug IN ('<tag-slug>')
WHERE ct.slug = '<slug>'
ON CONFLICT DO NOTHING;
```

- 既存のタグ: `number`（数字）、`beginner`（初心者向け）、`reflex`（反射神経）、`daily`（日常で使える。ツールに付けている）。開発用シードにだけあるタグもあるので、使うタグは必ず `INSERT ... ON CONFLICT DO NOTHING` で作る
- 開発用シード（`db/seed/local/R__seed_local_contents.sql`）に同じ slug がある場合も、`ON CONFLICT (slug) DO NOTHING` で衝突しない。ただしその場合、シード側の title・description が残るので、UPDATE も入れる（例: `V23__insert_game_block_drop.sql`）
- 機能や操作を変えて説明・遊び方が古くなったら、`UPDATE contents SET description = …, how_to_play = …, updated_at = now() WHERE slug = …` を新しいバージョンで追加する

再起動と確認（Bash ツール）:

```bash
wsl.exe -d Ubuntu -- bash -ic "cd ~/repos/game-web-site/back-end && make restart" 2>&1 | grep -v bogus | tail -2
for i in $(seq 1 30); do r=$(curl -s --max-time 3 http://localhost:8080/api/v1/contents/<slug> | grep -o '"slug":"<slug>"[^,]*,"type":"[^"]*","title":"[^"]*"'); if [ -n "$r" ]; then echo "$r"; break; fi; sleep 4; done
curl -s -o /dev/null -w "play page: %{http_code}\n" --max-time 60 http://localhost:3000/play/<slug>
```

適用状況は `docker compose exec -T db psql -U backend -d backend -c "select version, description, success from flyway_schema_history order by installed_rank desc limit 5;"` で確認できる（WSL の `back-end` ディレクトリで実行）。

## 5. サムネイル

- ユーザーが `public/images/games/<名前>/main.png`（ツールは `public/images/tools/<名前>/main.png`）に置く。フォルダ名は slug のこともあれば camelCase（`blockDrop`・`charCounter`）のこともあるので、置かれたパスをそのまま使う。パスを言われなかったら `find public/images -newer <前回の画像> -type f` で探す
- Read ツールで画像を見て、内容（写っている計算や値が正しいか）とサイズ（`file` コマンド）を確認する。カードは 3:2 で `object-cover` なので、比率が違うと端が切れることを、どこが切れるかと一緒に伝える
- `UPDATE contents SET thumbnail_url = '/images/<games または tools>/<名前>/main.png', updated_at = now() WHERE slug = '<slug>';` のマイグレーションを追加し、再起動して API で確認する
- 画像の配信確認: `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/images/<games または tools>/<名前>/main.png`

## 6. キャッシュ

- 開発中（`npm run dev`）は、API レスポンスの ISR キャッシュ（`services/contents.ts` の `REVALIDATE_SECONDS`）と画像の最適化（`next.config.ts` の `images.unoptimized`）を無効にしている。DB や画像を変えたら、ブラウザの再読み込みで反映される
- それでも古い表示が残るときは、ブラウザの Router Cache なので、強制再読み込み（`Ctrl + Shift + R`）を案内する
- 本番では、一覧・詳細は1時間キャッシュされる。公開後に画像を差し替えるときはファイル名を変える
