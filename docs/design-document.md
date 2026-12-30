# ピコプラ — Design Document

> Version 2.1 — 2026-08-09
>
> **ステータス: To-Be仕様（未実装）**
> 本ドキュメント作成時点で `front-end` は `create-next-app` の初期スキャフォールドのままであり、以下に記載のカラートークン・フォント・ルーティング・コンポーネント・データ構造は**未実装**。実装を進める際は本ドキュメントに沿って作成し、乖離が出た場合はこのファイルを都度更新すること。
>
> **v2.1での変更点（doc-repoとの整合）**: doc-repo側のドキュメント（`requirements.md` / `api-design.md` / `ER.md` / `auth.md` / `tech-stack.md`）を正として以下を修正した。
> 1. サムネイルを絵文字＋グラデーションから**画像（`thumbnailUrl`）方式**に変更（`ER.md` の `thumbnail_url` カラム、S3運用に合わせる）
> 2. ログインを**専用ページ（`/login`）からモーダル方式**に変更（`auth.md` 「未ログイン時はログインモーダルを表示」に合わせる）
> 3. コンテンツ識別子・ルーティングを **`id` から `slug` ベース**に変更（`api-design.md` の `/contents/{slug}` に合わせる）
> 4. 抜けていた画面（ツール一覧、プロフィール編集、プレイ履歴）を追加

---

## 1. デザイン原則

| 原則 | 方針 |
|---|---|
| **ゲームが主役** | コンテンツ（サムネイル・タイトル）に視線が向くよう余白を広く取る |
| **シンプル & モダン** | Apple / Material Design に近い、情報密度を抑えたミニマルなUI |
| **スコープの分離** | ゲーム系（スコア・ランキングあり）とツール系（なし）で画面構成を分ける |
| **リリース初期対応** | 評価・プレイ数・人気順位は非表示 |

---

## 2. カラートークン

`src/styles/theme.css` で管理。Tailwind クラスは `@theme inline` でマッピング。

```css
:root {
  /* Ground */
  --background:   #f8fafc;   /* ページ背景 */
  --foreground:   #0f172a;   /* デフォルトテキスト */

  /* Surface */
  --card:         #ffffff;   /* カード・パネル・ヘッダー背景 */
  --card-foreground: #0f172a;

  /* Primary — ブルー */
  --primary:      #1d5bdf;
  --primary-foreground: #ffffff;

  /* Secondary */
  --secondary:    #f1f5f9;   /* 入力フィールド・タブバー背景 */
  --secondary-foreground: #475569;

  /* Muted */
  --muted:        #f1f5f9;
  --muted-foreground: #55647a;  /* サブテキスト・ラベル */

  /* Accent — ライトブルー */
  --accent:       #eff6ff;   /* ハイライト背景（自分の行・タブアクティブ）*/
  --accent-foreground: #1d4ed8;

  /* Structural */
  --border:       #e2e8f0;   /* 全ての線・区切り */
  --ring:         #93c5fd;   /* フォーカスリング */

  /* Shape */
  --radius:       0.875rem;  /* 14px — ベースの角丸 */
}
```

### ダークモード

`.dark` クラスで上書き。

```css
.dark {
  --background: #0f172a;
  --foreground: #f1f5f9;
  --card:       #1e293b;
  --secondary:  #273549;
  --muted:      #273549;
  --muted-foreground: #94a3b8;
  --accent:     #1e3a5f;
  --accent-foreground: #93c5fd;
  --border:     #334155;
  --primary:    #3b82f6;
  --ring:       #60a5fa;
  /* ...他省略 */
}
```

### 文字の色の濃さ

文字と背景の明るさの差（コントラスト比）は **4.5:1 以上**にする（Lighthouse の「ユーザー補助」の基準。`e2e/accessibility.spec.ts` で確かめる）。

- `muted-foreground` は、いちばん濃い置き場所（`bg-slate-200` のタブ）でも足りる濃さにしてある。文字に `text-slate-400` など、これより薄い灰色を使わない
- カテゴリの色（`CATEGORY_COLORS`）は、白い背景の小さな文字と、白い文字を載せるボタンの両方で足りる色にする
- 白い文字を載せる `sky` は 700 以上にする（NEW の印）

### カラー使用ルール

```
bg-background    → ページ全体の背景
bg-card          → カード・モーダル・ヘッダー・フッター・サイドバー
bg-secondary     → 入力フィールド・タブバー・バッジ背景
bg-accent        → 自分の行・選択ハイライト
bg-primary       → Primary ボタン・バッジ
text-foreground  → 本文・見出し
text-muted-foreground → ラベル・補足・プレースホルダー
border-border    → 全ての border（ハードコード禁止）
```

---

## 3. タイポグラフィ

```css
/* src/styles/fonts.css */
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+JP:wght@400;500;700&display=swap');
```

`body` に一度だけ定義（`src/styles/theme.css`）:

```css
body {
  font-family: 'Inter', 'Noto Sans JP', sans-serif;
}
```

### タイプスケール

| Role | Class | Size | Weight | 用途 |
|---|---|---|---|---|
| Display | `text-4xl` / `text-6xl` | 36–60px | `font-bold` | ヒーローH1 |
| Title | `text-3xl` | 30px | `font-bold` | ページタイトル |
| Heading | `text-xl` / `text-2xl` | 20–24px | `font-bold` | セクション見出し |
| Subheading | `text-base` / `text-lg` | 16–18px | `font-semibold` | カードタイトル |
| Body | `text-sm` | 14px | `font-normal` / `font-medium` | 本文・説明 |
| Label | `text-xs` | 12px | `font-medium` / `font-semibold` | バッジ・補足 |
| Micro | `text-2xs` | 10px | `font-bold` | NEWバッジ・スコアラベル |

`text-2xs` は `@theme inline` でカスタム定義（`--text-2xs: 0.625rem`）。

実装では `src/components/ui/Text.tsx` の `Text` コンポーネントを使う。`variant`（`display` / `title` / `heading` / `subheading` / `body` / `label` / `micro`）が上表の Role に対応し、`tone`（`default` / `muted` / `inherit`）で色を指定する。タグは variant ごとの既定値（heading → `h2` など）を持ち、`as` で上書きできる。一度きりの装飾（グラデーション文字など）は `className` で上書きしてよい。

> 実装上、Subheading（カードタイトル）はデザインに合わせて `font-bold` としている。

---

## 4. 角丸（Border Radius）

| Tailwind | px | 用途 |
|---|---|---|
| `rounded-lg` | 8px | アクセントチップ（小） |
| `rounded-xl` | 12px | 入力フィールド・ナビリンク・アイコンボタン・タブ |
| `rounded-2xl` | 16px | **メインボタン**・カードリスト行・中型パネル |
| `rounded-3xl` | 24px | ゲームカード・ヒーロー・モーダル・ログインフォーム |
| `rounded-full` | 9999px | アバター・浮きアイコン |

### ルール

- **アクションボタン** → `rounded-2xl`
- **アイコンボタン / 入力 / タブ** → `rounded-xl`
- **カード / モーダル / 大型パネル** → `rounded-3xl`

---

## 5. スペーシング

```
/* コンテナ */
max-w-7xl mx-auto px-4 sm:px-6   /* 全ページ共通 */
py-8                               /* ページ上下パディング */

/* セクション間 */
space-y-16   /* ホームページのセクション間 */
gap-8 / gap-10  /* グリッド・サイドバー間 */

/* カード内部 */
p-3.5   /* デフォルトゲームカード */
p-5     /* サイドバーカード */
p-6     /* 標準パネル・スコアボード */
p-7     /* ログインフォーム */
```

### グリッド

```
grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5   /* ゲームカード（標準） */
grid-cols-1 sm:grid-cols-2 gap-5                  /* 大カード (size="large") */
grid-cols-1 lg:grid-cols-3 gap-10                 /* 詳細ページ（メイン2/3 + サイドバー1/3） */
```

---

## 6. シャドウ

| Class | 用途 |
|---|---|
| `shadow-sm` | カード（デフォルト）・ヘッダー・ボタン |
| `shadow-md` | ロゴアイコン |
| `shadow-lg` | カードホバー・CTAボタン |
| `shadow-xl` | ログインカード・モーダル |
| `shadow-2xl` | ヒーロー絵文字・リザルトモーダル |

**カラー付きシャドウは使わない**（`shadow-blue-*` など）。

---

## 7. ボタンパターン

```tsx
// Primary
<button className="flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition-all shadow-sm">
  ラベル
</button>

// Secondary / Outline
<button className="flex items-center justify-center gap-2 px-6 py-3 rounded-2xl border border-border text-sm font-medium text-foreground hover:bg-secondary active:scale-[0.98] transition-colors">
  ラベル
</button>

// Ghost (テキストリンク風)
<button className="text-sm text-primary hover:text-primary/80 font-medium transition-colors">
  テキスト
</button>

// Icon Button
<button className="w-9 h-9 flex items-center justify-center rounded-xl border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
  <Icon size={16} />
</button>

// Gradient Play Button（ゲームカード専用・カテゴリカラー使用）
<button
  className="flex items-center justify-center gap-1.5 w-full py-2.5 rounded-xl text-xs font-semibold text-white hover:opacity-90 active:scale-[0.98] transition-all"
  style={{ background: `linear-gradient(135deg, ${categoryColor.from}, ${categoryColor.to})` }}
>
  <Play size={11} className="fill-white" />
  プレイ
</button>
```

> `from`/`to` は Game 自体のフィールドではなく、`category.slug` をキーにした固定マップ `CATEGORY_COLORS`（`constants/categoryColors.ts` に定義）から引く。API の `category` はカラー情報を持たないため、カテゴリごとの配色はフロントエンド側の定数として管理する（新カテゴリ追加時はこのマップの更新が必要）。

### ホバー統一ルール

| 場合 | クラス |
|---|---|
| 背景色が変わるボタン | `hover:opacity-90 transition-opacity` |
| テキスト色が変わるリンク | `hover:text-primary/80 transition-colors` |
| 背景が secondary に変わるボタン | `hover:bg-secondary transition-colors` |
| `hover:bg-blue-700` など直接色指定 | **禁止** |

---

## 8. カードパターン

```tsx
// Standard Game Card (size="default")
<div className="group relative bg-card rounded-3xl border border-border overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-1.5 transition-all duration-300 cursor-pointer flex flex-col">
  {/* Thumbnail: h-36, next/image（object-cover, 遅延読み込み） */}
  <Image src={content.thumbnailUrl} alt={content.title} fill className="object-cover" loading="lazy" />
  {/* Info: p-3.5 */}
</div>

// Large Game Card (size="large")
<div className="group relative bg-card rounded-2xl border border-border overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-1.5 transition-all duration-300 cursor-pointer flex flex-col sm:flex-row">
  {/* Thumbnail: h-44 sm:w-48, next/image（object-cover, 遅延読み込み） */}
  {/* Info: p-5 */}
</div>

// Panel / Sidebar Card
<div className="bg-card rounded-3xl border border-border p-5">
  ...
</div>
```

サムネイルは `next/image`（`fill` + `object-cover`）を使用する。`requirements.md` 9章の非機能要件「画像の遅延読み込み」を満たすため、`next/image` の標準遅延読み込みに任せ、独自実装は行わない。画像未設定時のプレースホルダー（グレー背景 or カテゴリカラーの単色背景）は別途フォールバック仕様として検討する。

ホバーの浮き上がりは **両サイズとも `-translate-y-1.5`** で統一。

---

## 9. バッジ・ラベル

```tsx
// Category label（カード内・カテゴリカラー使用）
<span className="text-2xs font-bold uppercase tracking-wide" style={{ color: categoryColor.from }}>
  {category.name}
</span>

// NEW badge
<span className="px-2 py-0.5 text-2xs font-bold rounded-lg text-white" style={{ background: categoryColor.from }}>
  NEW
</span>

// Tag chip
<span className="px-3 py-1 rounded-xl text-xs font-medium bg-secondary border border-border text-muted-foreground">
  #{tag}
</span>

// Status chip（自分の行・あなた表示）
<span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-accent text-primary">
  あなた: {rank}位
</span>

// YOU badge（ランキング行内）
<span className="ml-2 text-2xs px-1.5 py-0.5 rounded bg-primary/15 text-primary font-semibold">
  YOU
</span>
```

---

## 10. 入力フィールド

```tsx
// Standard input
<input className="w-full px-4 py-2.5 rounded-xl bg-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 focus:bg-card transition-colors" />

// Search input（アイコン付き）
<div className="relative">
  <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
  <input className="w-full pl-10 pr-4 py-2 rounded-xl bg-secondary border border-border text-sm focus:outline-none focus:border-primary/50 focus:bg-card transition-colors" />
</div>
```

---

## 11. アニメーション

| 効果 | クラス | 用途 |
|---|---|---|
| カードホバー浮き上がり | `hover:-translate-y-1.5 transition-all duration-300` | ゲームカード（全サイズ共通） |
| ボタン押下縮小 | `active:scale-[0.98] transition-all` | ボタン全般 |
| アイコンホバー拡大 | `hover:scale-110 active:scale-95 transition-all` | お気に入りボタン |
| 絵文字ホバー拡大 | `group-hover:scale-110 transition-transform duration-300` | カードサムネイル |
| 色遷移 | `transition-colors` | リンク・アイコン・テキスト |
| 不透明度遷移 | `transition-opacity` | `hover:opacity-90` のボタン |
| バックドロップブラー | `backdrop-blur-xl` | ヘッダー・モーダル背景 |

アニメーションは **控えめ** に使用。`duration-300` をデフォルトとし、それ以上は使わない。

---

## 12. レスポンシブブレークポイント

```
sm: 640px   → 2→3〜4カラム、横並びレイアウト切替、左右余白 px-4 → px-6
lg: 1024px  → ヘッダーナビ表示切替（未満はハンバーガーメニュー）、詳細ページのサイドバーレイアウト
max-w-7xl   → コンテナ最大幅（1280px）
```

- 最小対応幅は 360px（横スクロールが出ないこと）
- ヘッダーは lg 未満でロゴ＋検索アイコン＋メニューボタンだけにし、ナビ・検索・お気に入り・プロフィール・ログインは右から出るメニュー（`components/ui/Sheet`）にまとめる。md ではナビとアカウント操作だけで横幅が埋まり検索欄が潰れるため lg で切り替える
- 詳細ページは lg 未満でサイドバーが下に回るため、プレイ／お気に入りのカードだけはタイトルの直後に出す

---

## 13. ページ別の構成ルール

| ページ | スコア表示 | ランキング | お気に入り | 評価（星）|
|---|---|---|---|---|
| ホーム | ❌ | ❌ | ❌ | ❌ |
| ゲーム一覧 | ❌ | ❌ | ✅ | ❌ |
| ツール一覧 | ❌ | ❌ | ✅ | ❌ |
| コンテンツ詳細（ゲーム） | ✅ | ✅ TOP100（同一ページ内） | ✅ | ❌ |
| コンテンツ詳細（ツール） | ❌ | ❌ | ✅ | ❌ |
| プレイ画面（ゲーム） | ✅ | ✅ 終了後モーダル | ❌ | ❌ |
| プレイ画面（ツール） | ❌ | ❌ | ❌ | ❌ |
| プロフィール | ✅ マイランキング | ✅ | ✅ | ❌ |

ゲーム / ツールの判別は API の `content.type`（`"GAME" | "TOOL"`）で行う（14章・15章参照）。一覧画面はゲーム/ツールで別ルートに分けるが、詳細画面・プレイ画面は同一ルート内で `type` に応じて表示を出し分ける（`requirements.md` 7.4 は「ゲーム詳細」を単一画面として定義しているため）。

### プロフィールページの内部構成

`requirements.md` 7.8 に基づき、プロフィールは以下をタブ切替で表示する単一ページとする（別ルートには分けない）。

- お気に入り（カード表示）
- 最近遊んだゲーム / プレイ履歴（カード表示）
- マイランキング（ゲームごとのベストスコア・現在順位）

「編集」操作はページ遷移せず、インライン編集フォームに切り替える（14章「抜けていた画面」注記も参照）。

---

## 14. ルーティング構成

```
/                   → HomePage（ルートレイアウト内）
/games・/tools・/contents → ContentListPage（ルートレイアウト内・ゲーム/ツール共通。/contents は両方）
/contents/:slug       → ContentDetailPage（ルートレイアウト内・ゲーム/ツール共通、typeで出し分け）
/favorites          → FavoritesPage（ルートレイアウト内）
/profile            → ProfilePage（ルートレイアウト内・タブ切替 + インライン編集、13章参照）
/play/:slug         → GamePlayPage（全画面・ルートレイアウト外）
```

`/play/:slug` はヘッダー・フッターなし。

> 補足: front-end は Next.js（App Router）採用のため、上記パスは `react-router-dom` の Route 定義ではなく `src/app/` 配下のディレクトリ構成（`app/contents/page.tsx`、`app/contents/[slug]/page.tsx` 等）で実装すること。`/play/:slug` はルートレイアウトを分離するため、Route Group（例: `app/(fullscreen)/play/[slug]/page.tsx`）の利用を検討する。

### 識別子は `slug`（`id` ではない）

`api-design.md` の全エンドポイントは `/contents/{slug}` であり、内部PKの `id`（uuid）はURLに出さない。ルーティング・リンク生成は必ず `content.slug` を使用する（`content.id` はキー用途・内部参照のみ）。

### ログインは専用ページではなくモーダル

`auth.md` に「未ログイン時はログインモーダルを表示し、ログイン後に元の操作へ戻る」と明記されているため、v2.0にあった `/login` ページは**廃止**する。ログインUIは `components/auth/LoginModal`（ルートレイアウトに1つだけ配置するグローバルモーダル）として実装し、以下のトリガーから `hooks/useLoginModal` の `open()` で開く（開閉状態は Jotai の `atoms/loginModal`）。

- ヘッダーの「ログイン」ボタン
- 未ログイン状態で認証必須の操作を行った時（お気に入り登録・プロフィールアクセスなど）
- ゲーム終了時のリザルトの、未ログイン向けのログインの案内（`requirements.md` 7.5）。未ログインでもリザルトで名前を入れればゲストとしてランキングに登録できるため、ログインは控えめに案内する

モーダルはGoogleログインボタンとメール登録/ログインフォームの両方を持つ（`api-design.md` の `/auth/register` `/auth/login` `/oauth2/authorization/google` に対応）。モーダルを閉じても元のURLはそのまま維持される（画面遷移は発生しない）。

実装上の補足（Figma「LOGIN画面」をモーダル内に配置）:

- 新規登録はデザイン未作成のため、ログインフォームと同じスタイルでモーダル内に切替表示する（ニックネーム・メールアドレス・パスワード）。登録APIはトークンを発行しないため、登録成功後に同じ認証情報でログインする
- 「お忘れの場合」（パスワード再設定）は `auth.md` でスコープ外のため表示しない
- 利用規約・プライバシーポリシーはページ未作成のため、リンクにせず文言のみ表示する
- Googleログインは `/api/v1/oauth2/authorization/google?redirect=<現在の画面>` への画面遷移で開始する。失敗時は back-end が `?authError=oauth_failed` を付けて戻すため、モーダルを開いてエラーを表示し、クエリは削除する

### 抜けていた画面の扱い

`requirements.md` 6章の画面一覧のうち、v2.0で漏れていた画面は以下の方針で追加する。

| 画面 | 扱い |
|---|---|
| ツール一覧 | ゲーム一覧と同じ作りの画面を `/tools` で表示する（2026-12-14 に `/contents?type=TOOL` から変えた） |
| プロフィール編集 | 別ルートにはせず、`/profile` 内のインライン編集フォームとして実装（13章参照） |
| ランキング | 別ルートにはせず、`/contents/:slug`（コンテンツ詳細）内のTOP100セクションとして実装（`requirements.md` 7.4 の記述に準拠） |
| プレイ履歴 | 別ルートにはせず、`/profile` 内の「最近遊んだゲーム」タブとして実装（`requirements.md` 7.8 準拠）。`architecture.md` に例示されている `app/history` ディレクトリを使う場合は、`/profile` のタブ用の内部実装（hooks/servicesの置き場所）として使用し、独立した訪問可能ルートにはしない |

---

## 15. データ構造

`../doc-repo/03-api/api-design.md` の `Contents API` レスポンスをそのままの形に近づけたView Modelとする。API契約と齟齬が出た場合は `03-api/api-design.md` 側の更新を先に行うこと。

```ts
type ContentType = 'GAME' | 'TOOL';

interface Category {
  id: string;
  name: string;
  slug: string;
}

// 一覧（GET /contents）の1件
interface ContentSummary {
  id: string;                   // 内部参照用（uuid）。URLには使わない
  slug: string;                 // ルーティングに使用
  type: ContentType;
  title: string;
  description: string | null;   // 未設定時は null
  thumbnailUrl: string | null;  // 未設定時は null（フォールバック表示）
  category: Category;
  playCount: number;            // sort=popular に使用。バッジ等では非表示（16章）
  favoriteCount: number;
  recommended: boolean;
  createdAt: string;            // ISO 8601。公開から14日以内なら NEW バッジを表示（フロントで算出）
}

// 詳細（GET /contents/{slug}）
interface ContentDetail extends Omit<ContentSummary, 'recommended'> {
  tags: { id: string; name: string; slug: string }[];  // タグ名の昇順
  isFavorite: boolean;          // 未ログイン時は常に false
  myBestScore: number | null;   // 未ログイン時は常に null
  myRank: number | null;        // 未ログイン時は常に null
}
```

### v2.0からの変更点

- `id`（uuid）に加えて `slug` を追加。ルーティング・リンク生成は `slug` を使う（14章）
- `emoji` / `gradient` を廃止し `thumbnailUrl` を追加（8章「画像方式」に伴う変更）
- `isTool` を廃止し、API と同じ `type: 'GAME' | 'TOOL'` に統一（真偽値の重複管理を避ける）
- `isFeatured` / `isRecommended` / `isRecommendedTool` を廃止し、API と同じ `recommended: boolean` に統一（`ER.md` の `RECOMMENDED_CONTENTS` テーブルは優先度・期間を持つが、フロントで消費するのは真偽値のみ）
- `tags: string[]` を廃止（`ER.md` / `api-design.md` にタグ相当のカラム・フィールドが存在しないため。タグ絞り込みUIが必要な場合はバックエンドへの追加要望として別途起票する）
  - → ゲーム詳細画面の実装に伴い、`TAGS` / `CONTENT_TAGS` テーブルと詳細APIの `tags`（`{ id, name, slug }[]`）として復活
- `bestScore` → `myBestScore`、命名をAPIレスポンスに合わせた
- `longDescription` を `description` に統合（API側は `description` 一本のみ）
- `isFavorite` を追加（お気に入りボタンの表示状態に必要）

`playCount` / `favoriteCount` はAPIレスポンスに存在するため型としては保持するが、1章の方針どおりUI上のバッジ・数値としては表示しない（`sort=popular` の内部計算にのみ使用）。

---

## 16. 既知の改善候補（将来対応）

```
- Button / Input / Badge などの共通コンポーネント化
  （tech-stack.md で shadcn/ui が採用されたため、本ドキュメントの生Tailwind実装例は
   shadcn/ui のコンポーネント（Button/Input/Badge/Dialog等）への置き換えを前提に見直すこと。
   LoginModalも shadcn/ui の Dialog をベースに実装する想定）
- ダークモードの UI 確認・テスト（トークンは定義済み）
- サムネイル未設定時のフォールバック表示（画像方式への変更に伴う新規課題、8章参照）
- カテゴリカラーマップ（CATEGORY_COLORS）の定義・カテゴリ追加時の運用ルール整備
- タグ機能（tags）はAPI/DBに未定義のため、必要であれば別途データモデル拡張を検討
- ゲームスコアの永続化は `POST /contents/{slug}/scores` で実装済み仕様のため、フロント側はAPI呼び出しに集約する
```
