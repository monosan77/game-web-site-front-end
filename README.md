# ピコプラ（front-end）

ブラウザだけで遊べるミニゲームと、日常で使える便利ツールを集めたサイト **ピコプラ** の front-end です。
ゲームはスコアを登録してランキングで競えます。インストールや登録なしで、PC でもスマホでもすぐに使えます。

- サイト: https://pikopla.com （2026年12月に PlayHub から改名）
- back-end（Spring Boot）: [monosan77/game-web-site-back-end](https://github.com/monosan77/game-web-site-back-end)

| 一覧（PC） | トップ（スマホ） | 詳細（スマホ） | プレイ中（スマホ） |
| --- | --- | --- | --- |
| <img src="docs/images/list-pc.png" width="420" alt="ゲーム・ツールの一覧"> | <img src="docs/images/home-phone.png" width="160" alt="トップページ"> | <img src="docs/images/detail-phone.png" width="160" alt="ゲームの詳細ページ"> | <img src="docs/images/play-phone.png" width="160" alt="2048 のプレイ画面"> |

## 主な機能

- **ゲーム 11 本**: 2048・スネーク・ブロック崩し・ソリティア・マインスイーパーなど。PC はキーボードとマウス、スマホはスワイプとタップで遊べる
- **便利ツール 7 本**: 割り勘・ルーレット・チーム分け・タイマー・文字数カウンター・和暦変換・日付計算
- **ランキング**: ゲームごとのスコアのランキングと、自分の順位（マイランキング）
- **アカウント**: Google アカウントか、メールアドレスで登録・ログイン。プロフィール・お気に入り・退会
- **探す**: カテゴリ・タグ・キーワード検索、新着・人気・名前順の並び替え、おすすめ

## 技術

| 分野 | 使っているもの |
| --- | --- |
| フレームワーク | Next.js 16（App Router）・React 19・TypeScript |
| 見た目 | Tailwind CSS 4・Base UI（shadcn/ui）・lucide-react |
| データ取得・状態 | TanStack Query・Jotai |
| テスト | Playwright（E2E） |
| 品質 | ESLint・Prettier・lefthook（push の前のチェック） |
| 本番 | Docker（Node 24）・AWS ECS Fargate・CloudFront |
| CI/CD | GitHub Actions（チェック・E2E・脆弱性の検査・デプロイ）・Dependabot |

## 全体の構成

```mermaid
flowchart LR
  user[ブラウザ] -->|HTTPS| cf[CloudFront]
  cf --> alb[内部 ALB]
  alb --> fe[front-end<br>Next.js / ECS]
  fe -->|/api/v1/*| be[back-end<br>Spring Boot / ECS]
  be --> db[(PostgreSQL<br>RDS)]
```

- ブラウザは front-end とだけ通信する。API（`/api/v1/*`）も front-end が back-end へ転送するので、ログインの Cookie を同じドメインで扱える（CORS が要らない）
- ALB はインターネットから直接つながらない。入口は CloudFront だけ
- インフラは Terraform で管理している（別リポジトリ・非公開）

## 工夫したところ

**ゲームを足しやすく、壊しにくく**
- ゲームは共通の外枠（ヘッダー・スコア・一時停止・リスタート・ゲームオーバー）の中に載せる作り。ゲームごとに書くのは本体だけ
- E2E が、登録されている**すべての**ゲーム・ツールを実際のブラウザで開いて操作し、エラーが出ないかを確かめる。新しいゲームを足しても、テストを書き足す必要がない
- 新しいゲームは「下書き」のまま本番に出す。一覧や検索には出ず、URL を知っている人だけが開けるので、本番で確かめてから公開できる

**速さと検索**
- 詳細やプレイの画面はビルドのときに作り、定期的に作り直す（ISR）。画像は CloudFront でキャッシュする
- サイトマップ・構造化データ・共有用の画像（OGP）を、ゲームを登録するだけで自動で出す

**安全**
- ログインのトークンは HttpOnly Cookie に入れ、JavaScript から読めないようにしている。CSRF 対策もしている
- ログインの試行回数の制限と、ありえないスコアを登録させない対策（ゲームごとの上限・送信回数）は back-end で行う
- ライブラリと本番のイメージの脆弱性を、PR ごとと毎週検査する（npm audit・Trivy）。重大なものは Dependabot が更新の PR を作る
- HSTS などのセキュリティ用のヘッダーを CloudFront で付けている

**スマホからでも開発できる**
- [Claude Code](https://claude.com/claude-code) と一緒に開発している。ゲーム作りの進め方をスキル（[.claude/skills/create-game](.claude/skills/create-game/SKILL.md)）にまとめ、スマホからでも同じ流れで作れるようにしている
- マージの前に、いくつかの端末サイズで画面の画像と GIF を自動で撮って確かめる

## 開発の始め方

必要なもの: Node.js 24・Docker（back-end を動かすため）

```bash
# 1. back-end を起動する（隣に clone しておく。http://localhost:8080）
git clone https://github.com/monosan77/game-web-site-back-end.git ../back-end
make -C ../back-end up

# 2. front-end を起動する（http://localhost:3000）
cp .env.example .env    # そのままでよい（API_BASE_URL は http://localhost:8080/api/v1）
npm install             # push の前のチェック（lefthook）も設定される
npm run dev
```

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバー |
| `npm run lint` / `npm run typecheck` / `npm run format:check` | lint・型チェック・整形の確認（`npm run format` で整形） |
| `npm run e2e` | E2E テスト（初回は `npx playwright install chromium`）。back-end と開発サーバーが動いていなければ自動で起動する |
| `npm run build` | 本番用のビルド |

`git push` の前に、lefthook が lint・型チェック・整形・ビルド・E2E を実行します（[docs/git-hooks.md](docs/git-hooks.md)）。

## ドキュメント

| ファイル | 内容 |
| --- | --- |
| [docs/architecture.md](docs/architecture.md) | 設計の方針・ディレクトリの構成・共通部品 |
| [docs/e2e.md](docs/e2e.md) | E2E テストの範囲と書き方 |
| [docs/git-hooks.md](docs/git-hooks.md) | push の前のチェック |
| [docs/analytics.md](docs/analytics.md) | 計測（Google アナリティクス） |
| [docs/screen-transition.md](docs/screen-transition.md) | 画面の一覧と遷移 |
| [AGENTS.md](AGENTS.md) | AI エージェント（Claude Code など）向けの作業の決まり |

API・認証・データモデルなど、back-end と共有する設計は別のリポジトリ（非公開）にまとめています。
