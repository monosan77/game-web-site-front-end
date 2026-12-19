# 画面の画像・GIF を撮って渡す

マージして本番の下書きに出す前に、いくつかの端末サイズで画面を撮って、ユーザーに見てもらう。見た目はここで先に固め、手触り（操作のしやすさ・速さ）だけを本番の下書きで確かめてもらう。マージして待つ回数を減らすため。

- **クラウド（スマホ）では必ず撮る。** 手元では、ユーザーが `localhost:3000` で遊べるので、頼まれたときだけ撮る
- 撮ったら、**渡す前に自分で画像を見る**（Read で開く）。はみ出し・重なり・小さすぎる文字やボタン・画面に収まらない盤面があれば、直してから撮り直す。直せないもの・判断に迷うものは、報告に書く
- 撮った画像は、front-end の `previews` ブランチ（main とつながらない、画像を置くための専用ブランチ）に置き、GitHub のページの URL を渡す。渡すのは、PR を作り終えたあとの、下書きができた報告の中（SKILL.md「ブランチとマージの順番」の4）

## 目次

1. 端末サイズ
2. 撮るタイミング
3. 撮り方
4. サムネイル
5. 渡し方
6. 公開したら消す
7. 紹介動画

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
| 詳細ページ（最初に見える範囲） | タイトル・サムネイル・プレイボタン |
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

// サムネイルの候補（--thumbnails のときだけ、PC の画面で呼ばれる。下の「4. サムネイル」）。
// candidate(見出し) で、その時点のプレイ画面を 3:2 で切り抜く。いちばん良いものを最初に撮る（最大3つ）
export async function thumbnails(page, { candidate }) {
  await page.goto(`/play/${slug}`);
  // …見栄えのする場面まで遊ぶ…
  await candidate("盤面が埋まってきたところ");
  // …別の場面…
  await candidate("コンボが出たところ");
}
```

- スワイプやドラッグは `page.mouse`（`move` → `down` → `move(…, { steps: 5 })` → `up`）で行う。タッチの端末でも、ゲームの pointer イベントに届く
- 操作する位置は、**画面に見えている範囲**にする。盤面が画面からはみ出していると、真ん中をスワイプしても画面の外になり、何も起きない（それ自体が画像で分かる問題なので、報告する）
- 乱数で始まりが変わるゲームでも、撮るたびに少し違ってよい

### 撮る

サムネイルの候補を先に撮り、1つ目を `main.png` として置いてから、ほかの画面を撮る（詳細ページの画像に、サムネイルが入った見え方が写るように）。

```bash
cd <front-end>
O=<スクラッチパッド>/preview/<slug>
node .claude/skills/create-game/scripts/capture-preview.mjs <スクラッチパッド>/preview/<slug>.mjs "$O" --thumbnails
mkdir -p public/images/<games または tools>/<名前> && cp "$O/thumbnail-1.png" public/images/<games または tools>/<名前>/main.png
# front-end を起動し直す（scripts/start-standalone.sh は起動のたびに public をコピーするので、ビルドし直さなくてよい）
node .claude/skills/create-game/scripts/capture-preview.mjs <スクラッチパッド>/preview/<slug>.mjs "$O"
```

出力フォルダに、PNG（`01-detail-phone.png` など）・GIF（`movie-phone.gif`・`movie-pc.gif`）と、それを並べた `README.md` ができる。最後に、ブラウザで起きたエラーがあれば表示される（あれば直す）。5サイズと GIF 2つで、1分前後かかる。

## 4. サムネイル

サムネイルも Playwright で撮り、下書きの PR に最初から入れる。ユーザーが撮ってアップロードする手間と、サムネイルのためだけの PR をなくすため。

- 形は、今あるサムネイルに合わせる。PC の画面（1366×768、1.5倍）で、ゲームはスコア・本体・操作の案内を、ツールは本体の中身を、まわりを少し含めて 3:2 で切り抜く（`candidate(見出し, Locator)` で切り抜く要素を変えられる）。一覧のカードと詳細の上の画像は横長で `object-cover` なので、上下が少し切れる
- **見栄えのする場面を作って撮る。** 始めたばかりの空の盤面ではなく、盤面が埋まってきた・大きな数字や色の違うものが並んでいる・演出が出ている、など何のゲームか一目で分かる場面。ツールは、入力した例と結果が出ている画面（例の値は、実際に使いそうなもの）
- 候補は2〜3つ、違う場面で撮る。いちばん良いと思うものを1つ目にし、`public/images/<games または tools>/<名前>/main.png` に置いて front-end の PR に入れる。back-end の PR の `thumbnail_url` にも、最初からこのパスを書いておく
- 撮ったら画像を自分で見る（切れ方・写っている値・スコアの数字が不自然でないか）
- 候補は README の先頭に「サムネイルの候補」として並ぶ。ユーザーが別の番号を選んだら、その画像を `main.png` にして同じ PR に push する（マージの前なので、ファイル名は変えなくてよい）。ユーザーが自分で撮った画像にしたいと言ったら、SKILL.md「6. サムネイルを設定する」のアップロードの手順にする

## 5. 渡し方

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

## 6. 公開したら消す

公開の PR（`R__contents.sql` を `true` にする）を作るときに、`previews` ブランチの `<slug>/` を消して push する（「5. 渡し方」の手順で、`rm -rf "$P/<slug>"` のあと `git -C "$P" add -A` → commit → push）。

## 7. 紹介動画

ゲームの紹介動画（X に付けて投稿したり、YouTube ショートに上げたりする縦長の動画）を撮る。下書きの間に撮って、doc-repo に入れておく。X の紹介ドラフトのタスク（doc-repo の `07-sns/x-posting.md`）が、そのゲームを紹介するときに、動画のダウンロードのリンクを通知に付ける。

- 形: 1080×1920・30fps・MP4（H.264）・20秒ほど。**BGM を必ず入れる**（スクリプトが入れる）。1本 1〜3MB
- 中身: スマホの画面（360×640）で、ゲームを自動で遊ばせて録画する。上の帯に「キャッチコピー／ゲーム名」、下の帯に「無料・登録なし／ピコプラ pikopla.com」を重ね、最後の約3.5秒にサイト名の画面を出す
- 音: `scripts/short-bgm.mjs` が合成するオリジナルの曲。**同じ曲を使い回さない**: 曲調（シナリオの `bgm.style`）でテンポ・コード・音色・ドラムを変え、メロディと調は slug から作るので、ゲームごとにちがう曲になる。見どころの瞬間（シナリオが `mark()` を呼んだところ）に音を重ね、映像と音で盛り上げる。最後の画面が始まるところで主和音でおさめ、最後の2秒で消える。音量は -17 LUFS ほど。著作権の心配がないよう、曲は借りずにここで作る

  | 曲調 | テンポ | コード | 合うゲーム |
  | --- | --- | --- | --- |
  | `calm` | 88 | Fmaj7 Em7 Dm7 Cmaj7（鉄琴のような音・ドラムは控えめ） | 考えて解くパズル（ナンプレ・色水わけなど） |
  | `pop` | 100 | Fmaj7 G Em7 Am7（マリンバのような音） | のんびりしたもの・サイト全体の紹介（スネークなど）。指定がないときもこれ |
  | `drive` | 116 | Am7 F C G（はじいた弦のような音・4つ打ち） | 動きの速いアクション（ブロックドロップ・ブロック崩しなど） |

  - ユーザーの感想で決めたこと: 音のない動画にしない。同じ曲の使い回しではなく、中身に合わせて変え、動画として魅力的にする。-13 LUFS（YouTube の基準より大きい）では大きすぎる。120BPM のピコピコした音（矩形波）は「ゲーム感が強すぎる」。曲調を足すときもこの範囲にする
  - 音だけ入れ直すとき（映像はそのまま。見どころの音は入らない）: `node scripts/short-bgm.mjs <出力.wav> <長さ> <最後の画面が始まる秒> <曲調> <slug>` で作り、ffmpeg で `-c:v copy -af loudnorm=I=-17:TP=-2:LRA=11 -c:a aac` で重ねる。見どころの音も入れたいときは撮り直す
  - 自分では音を聴けないので、報告で「音は聴いて確かめてほしい」と伝える
- 撮らないもの: ツール、自動操作を作るのが難しいゲーム（リズム系・言葉で遊ぶもの・相手の動きを読む対戦など）。報告にその理由を書く

### シナリオを書く

`shorts/<slug>.mjs` に、自動で遊ばせる手順を書く（例: `shorts/block-drop.mjs`・`snake.mjs`・`breakout.mjs`）。スクラッチパッドではなくここに置くのは、見た目を変えたときに撮り直せるようにするため。

| 書くもの | 内容 |
| --- | --- |
| `slug` `title` `catchCopy` | ゲームの slug、上の帯に出すゲーム名と、その上の一言（「4ライン同時消しが気持ちいい」「どこまで長くなれる？」など、見どころを短く） |
| `takes` `playSeconds` | 何回撮るか（いちばん良い回を使う。既定 1）と、遊ぶ場面の秒数（既定 20） |
| `prepare(page)` | 録画の前の準備。始めて、少し進めておく（最初の1〜2秒から見どころが映るようにする） |
| `play(page, { until, mark })` | 録画しながら `until`（時刻）まで遊ぶ。`{ score, note }` を返す。`score` がいちばん高い回が選ばれる（4ライン消しの回数・取った点など）。ゲームオーバーの画面が映る回は、`score` を下げて選ばれないようにする。見せ場で `mark("big")`（4ライン消し・爆弾など。きらっと上がる音とシンバル）、小さい出来事で `mark("small")`（リンゴを食べたなど。鈴の音1つ）を呼ぶ。`big` は1本に数回までにする（鳴りすぎると安っぽい） |
| `patches`（あれば） | 撮影のときだけ当てるコード（`{ file, find, replace }` の配列）。ゲームの状態を `window.__xx` から読めるようにする、見どころの多いステージから始める、など。スクリプトが撮る前に当て、終わったら（途中で止めても）元に戻す |
| `css`（あれば） | 撮影のときだけの見た目の調整（縦長の画面で盤面が小さくなるときに広げる、など） |
| `bgm`（あれば） | `{ style: "calm" \| "pop" \| "drive" }`。曲調（上の表）。ゲームの動きの速さと雰囲気で選ぶ |

自動操作の作り方:

- **ゲームの状態が要らないものは、画面の色から読む**（スネークはリンゴの赤・頭の白目・体の緑・障害物の灰色、ブロック崩しはボールの白）。ゲームのコードを書き換えずに済む
- **置き場所を考えるゲームは、`patches` で状態とロジックの関数を `window` に出し、全部の置き方を試して点を付ける**（ブロックドロップ）。キーは計画どおりに押せば、計画どおりに置かれる
- 自動操作には運が入るので、`takes` を 3 にして、いちばん良い回を選ぶ

### 撮る

開発サーバー（`npm run dev`）を相手にする（`patches` の書き換えをすぐ反映させるため。開発用の表示は、スクリプトが隠す）。back-end は「3. 撮り方」と同じく、下書きの行がある作業ブランチで動かしておく。

```bash
cd <front-end>
node .claude/skills/create-game/scripts/capture-short.mjs .claude/skills/create-game/shorts/<slug>.mjs <スクラッチパッド>/shorts/<slug>.mp4
```

- 初めて使うときは、MP4 を作る ffmpeg（`ffmpeg-static`）を `~/.cache/pikopla-ffmpeg` に取ってくる（Playwright に付いている ffmpeg は MP4 を作れない）
- 回ごとの点数（`note`）が出る。どの回もうまくいかないときは、`SHORT_DEBUG=<画像のパス>` を付けると、準備が終わったときの画面を保存する
- 撮ったら、1秒ごとの画像を取り出して自分で見る（見どころが入っているか・ゲームオーバーの画面が映っていないか・帯で盤面が隠れていないか）:

  ```bash
  FF=~/.cache/pikopla-ffmpeg/node_modules/ffmpeg-static/ffmpeg
  mkdir -p <スクラッチパッド>/shorts/frames && $FF -loglevel error -i <slug>.mp4 -vf fps=1,scale=360:640 <スクラッチパッド>/shorts/frames/f%02d.png
  ```

- 終わったら、`git status` で `patches` の書き換えが残っていないことを確かめる

ハマりどころ（スクリプトで対策済み。直すときに戻さない）:

| 起きたこと | 原因と対策 |
| --- | --- |
| 動画が 360×640 で粗い | 画面の倍率の指定だけでは、録画は等倍になる。Chrome を `--force-device-scale-factor=3` で起動する |
| 自動操作が途中から崩れる | 録画しながら動画にすると重く、ゲームの動きが遅れる。録画中は画像をためるだけにして、撮り終わってから動画にする |
| `patches` を当てたら、撮っている途中で最初に戻る | 開発サーバーが遅れてページを読み込み直す。先に一度開いて組み直しを済ませてから撮る |
| マウスで操作するゲームが動かない | 重ねた帯や最後の画面が、マウスの動きを横取りする。重ねるものは `pointer-events: none` にする |
| ページの読み込みが終わらない | 開発サーバーは通信が止まらないので、`networkidle` を待たない |

### 置く・渡す

```bash
cp <スクラッチパッド>/shorts/<slug>.mp4 <doc-repo>/07-sns/videos/<slug>.mp4
# <doc-repo>/07-sns/videos/README.md の表に1行足す（slug・ゲーム・見どころ）
git -C <doc-repo> add 07-sns/videos && git -C <doc-repo> commit -m "<タイトル> の紹介動画を足す" && git -C <doc-repo> push origin main
```

- doc-repo は main に直接コミットする運用（`05-workflow/workflow.md`）
- 下書きができた報告に、動画のリンクを書く（SKILL.md「ブランチとマージの順番」の4）。手元で作ったときは、Windows のダウンロードフォルダにも置くと、ユーザーがすぐ見られる
- 見た目を変えたゲームは、撮り直して同じ名前で上書きする。すでにあるゲームの動画も、シナリオを書けば同じ手順で撮れる
