# 画面の画像・GIF を撮って渡す

マージして本番の下書きに出す前に、いくつかの端末サイズで画面を撮って、ユーザーに見てもらう。見た目はここで先に固め、手触り（操作のしやすさ・速さ）だけを本番の下書きで確かめてもらう。マージして待つ回数を減らすため。

- **クラウド（スマホ）では必ず撮る。** 手元では、ユーザーが `localhost:3000` で遊べるので、頼まれたときだけ撮る
- 撮ったら、**渡す前に自分で画像を見る**（Read で開く）。はみ出し・重なり・小さすぎる文字やボタン・画面に収まらない盤面があれば、直してから撮り直す。直せないもの・判断に迷うものは、報告に書く
- 撮った画像は、front-end の `previews` ブランチ（main とつながらない、画像を置くための専用ブランチ）に置き、GitHub のページの URL を渡す。渡すのは、PR を作り終えたあとの、下書きができた報告の中（SKILL.md「ブランチとマージの順番」の4）

## 目次

1. 端末サイズ
2. 撮るタイミング
3. 撮り方
4. 渡し方
5. 公開したら消す

## 1. 端末サイズ

スクリプト（`scripts/capture-preview.mjs`）に決めてある。画像は全部のサイズで、GIF はスマホと PC だけで撮る（全部だと時間がかかるため）。

| 名前 | サイズ | 選んだ理由 |
| --- | --- | --- |
| スマホ小 | 360×640 | 日本で多い Android の幅。高さも低く、崩れやすさの基準になる |
| スマホ | 393×852 | 今の iPhone の標準 |
| スマホ横 | 852×393 | ゲームだけ（シナリオで `landscape = true`）。横にして遊ぶ人向け |
| タブレット | 820×1180 | iPad |
| PC | 1366×768 | よくあるノート PC |

スマホ・タブレットはタッチ操作の端末として開く（`hasTouch`）。タッチ向けのボタンや案内が出るかも写る。

## 2. 撮るタイミング

UI を確かめたい瞬間を撮る。全部を撮る必要はなく、そのゲーム・ツールにある場面だけを選ぶ。

| 場面 | 見てもらいたいこと |
| --- | --- |
| 詳細ページ（最初に見える範囲） | タイトル・サムネイル・「下書き」・プレイボタン |
| 詳細ページ（遊び方・使い方） | 改行や【操作】の書き方が読みやすいか |
| プレイ開始前 | 難易度・モードの選択、スタートボタン |
| プレイ中 | 盤面が画面に収まっているか、操作ボタンが指で押せる大きさか、スコアの表示 |
| 見せ場 | 得点・コンボ・そろった瞬間・ステージの切り替えなどの演出 |
| 結果 | ゲームオーバー・クリア・スコアとランキングの表示 |
| ツール | 入力前（最初の画面）・入力したあとの結果・エラーの表示・たたんだ欄を開いたところ |

GIF は「始める → 少し遊ぶ → 見せ場か結果」の流れを、10秒前後（長くても20秒で切れる）に収める。

## 3. 撮り方

### 準備（back-end と front-end を動かす）

撮るのは、本番と同じ形（ビルドしたもの）で動かした画面。dev サーバーだと、開発用の表示が写り込むため。

```bash
# back-end: 下書きの行がある作業ブランチにしてから起動する（クラウドは make up-host。environment.md「1. 環境の前提」）
git -C <back-end> switch <作業ブランチ>
make -C <back-end> up-host   # バックグラウンドで。手元は Docker Compose の back-end を再起動する

# front-end: ビルドして起動する（ビルドで back-end を使うので、back-end が動いてから）
cd <front-end>
npm run build
PORT=3000 sh scripts/start-standalone.sh   # バックグラウンドで
```

手元では、ユーザーが dev サーバー（3000番）を動かしているので、`PORT=3100` で起動し、`BASE_URL=http://localhost:3100` を付けて撮る。終わったら止める。

Playwright のブラウザが入っていなければ、`npx playwright install chromium` で入れる。**クラウドでダウンロードできなかったら、撮らずにそのことを報告する**（CI で撮る仕組みを足すかをユーザーと相談する）。

### シナリオを書く

どの画面をどのタイミングで撮るかを、スクラッチパッドに ES モジュールで書く。

```js
// <スクラッチパッド>/preview/<slug>.mjs
export const slug = "<slug>";
export const title = "<タイトル>";
export const landscape = true; // スマホ横でも撮る（ゲームだけ）
export const note = "スマホは画面下のボタンで操作。"; // README の先頭に出す説明（なくてよい）

// 端末サイズごとに呼ばれる。shot(名前, 見出し) でその時点の画面を撮る。
// size.mobile でタッチの端末かが分かる（操作をキーとスワイプで分ける）
export async function shots(page, { shot, size }) {
  await page.goto(`/contents/${slug}`);
  await shot("detail", "詳細ページ（最初に見える範囲）");
  await page.getByText("遊び方").first().scrollIntoViewIfNeeded();
  await shot("how-to-play", "詳細ページ（遊び方）");

  await page.goto(`/play/${slug}`);
  await page.getByTestId("game-body").locator(":scope > *").first().waitFor();
  await shot("start", "プレイ開始前");
  await page.getByRole("button", { name: "スタート" }).click();
  // …遊ぶ操作…
  await shot("playing", "プレイ中");
  // 結果まで早く進めたいときは、遊び方を工夫する（わざと負ける・手数の少ない手順をたどる）
  await shot("result", "結果");
  // 長いページ全体を撮るときは shot(名前, 見出し, { fullPage: true })
}

// GIF にする操作（スマホと PC で呼ばれる）。この関数が動いている間の画面が GIF になる
export async function movie(page, { size }) {
  await page.goto(`/play/${slug}`);
  // …始めて少し遊ぶ…
}
```

- スワイプやドラッグは `page.mouse`（`move` → `down` → `move(…, { steps: 5 })` → `up`）で行う。タッチの端末でも、ゲームの pointer イベントに届く
- 操作する位置は、**画面に見えている範囲**にする。盤面が画面からはみ出していると、真ん中をスワイプしても画面の外になり、何も起きない（それ自体が画像で分かる問題なので、報告する）
- 乱数で始まりが変わるゲームでも、撮るたびに少し違ってよい

### 撮る

```bash
cd <front-end>
node .claude/skills/create-game/scripts/capture-preview.mjs <スクラッチパッド>/preview/<slug>.mjs <スクラッチパッド>/preview/<slug>
```

出力フォルダに、PNG（`01-detail-phone.png` など）・GIF（`movie-phone.gif`・`movie-pc.gif`）と、それを並べた `README.md` ができる。最後に、ブラウザで起きたエラーがあれば表示される（あれば直す）。5サイズと GIF 2つで、1分前後かかる。

## 4. 渡し方

`previews` ブランチの `<slug>/` に置いて push する。作業ブランチを切り替えずに済むよう、別のフォルダ（worktree）で扱う。

```bash
cd <front-end>
P=<スクラッチパッド>/previews-worktree
git fetch origin previews
git worktree add -B previews "$P" origin/previews
rm -rf "$P/<slug>" && cp -r <スクラッチパッド>/preview/<slug> "$P/<slug>"
git -C "$P" add -A "<slug>"
git -C "$P" commit -m "<タイトル> の画面（<何を直したあとか>）"
LEFTHOOK=0 git -C "$P" push origin previews   # このブランチにはアプリがないので、push の前のチェックは止める
git worktree remove "$P"
```

渡す URL: `https://github.com/monosan77/game-web-site-front-end/tree/previews/<slug>`
（GitHub がフォルダの README を表示するので、スマホのブラウザで画像と GIF が並んで見える）

- 撮り直したら、同じフォルダを置き換えて push する（前の画像は履歴に残るだけで、ページには最新だけが出る）
- front-end は公開リポジトリなので、画像も誰でも見られる。コードは PR の時点で公開されているので、実質は変わらない

## 5. 公開したら消す

公開の PR（`R__contents.sql` を `true` にする）を作るときに、`previews` ブランチの `<slug>/` を消して push する（上の手順で、`rm -rf "$P/<slug>"` のあと `git -C "$P" add -A` → commit → push）。
