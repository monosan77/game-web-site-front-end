<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## 回答言語

ユーザーへの回答は、作業途中の報告・最終まとめを含めてすべて日本語で書くこと（コード・コマンド・識別子はそのままでよい）。

## プロジェクト共通ドキュメント

要件定義・API設計・認証設計・データモデルなど、back-endと共有する設計ドキュメントは `../doc-repo/` にある。作業前に `../doc-repo/AGENTS.md` を読むこと。

クラウド（Claude アプリの Code タブ・claude.ai/code）のセッションでは、doc-repo はリポジトリ名のフォルダ（`../game-web-site-doc-repo/` など、作業ディレクトリの親を `ls` して確かめる）にある。`../doc-repo/` と書いてあるところは読み替える。

ブランチ・PR の進め方と、クラウドで作業するときの違い（lefthook を止めていること、画面の確認は本番の下書きで行うことなど）は `../doc-repo/05-workflow/workflow.md` にある。作業を始める前に読むこと。

API・認証・データモデルに影響する変更を行う場合は、コードを変更する前に `../doc-repo/` 側の該当ドキュメントを更新してから着手する（back-endとの契約のため）。

front-end実装内部のドキュメントは以下を参照する。

- [docs/architecture.md](./docs/architecture.md) — レイヤー構成・ディレクトリ構造・状態管理方針
- [docs/screen-transition.md](./docs/screen-transition.md) — 画面遷移
- [docs/design-document.md](./docs/design-document.md) — 画面・UI設計
- [docs/analytics.md](./docs/analytics.md) — アクセス解析（GA4）の仕様と設計。計測するイベントを足す・変えるときに読む

ゲーム本体（`/play/[slug]`）の追加・改良は、`.claude/skills/create-game/` のスキルの進め方に従う（案出し → 仕様 → 実装 → DB 登録 → サムネイル → 調整）。

## 開発コマンド

- 初回は `.env.example` を `.env.local` にコピーし、`API_BASE_URL` をback-endのURLに合わせる（未設定時は `http://localhost:8080/api/v1`）
- `npm run dev` — 開発サーバー起動
- `npm run build` — 本番ビルド
- `npm run lint` — ESLint実行（コード変更後は必ず実行する）
- `npm run format` — Prettierで整形（`npm run format:check` は確認のみ）
- `npm run typecheck` — 型チェック（`next typegen` でルートの型を生成してから `tsc --noEmit`）
- `npm run e2e` — Playwright の E2E テスト（back-end と開発サーバーは自動で起動する。詳細は [docs/e2e.md](./docs/e2e.md)）。画面の動きに関わる変更をしたら実行する
- `git push` の前に lefthook が lint・型チェック・フォーマットチェック・ビルド・E2E を実行する（[docs/git-hooks.md](./docs/git-hooks.md)）。クラウドのセッションでは `LEFTHOOK=0` で止めているので、push の前に `npm run lint`・`npm run typecheck`・`npm run format:check` を自分で実行する
- PR では `lint`・`typecheck`・`format:check`（`check` ジョブ）と、back-end を立ち上げてのビルド・E2E（`e2e` ジョブ）が CI（`.github/workflows/check.yml`）で動く。main への push ではこれが通ってからデプロイする
- 脆弱性のチェックは `.github/workflows/security.yml`（PR・毎週月曜・手動）。`npm audit --audit-level=high` と、本番のイメージの Trivy のスキャン。デプロイの条件には入れていない（新しい脆弱性はコードを変えなくても見つかるため）

## 実装時の必須ルール

[docs/architecture.md](./docs/architecture.md) の詳細な設計思想はそちらに譲り、ここではエージェントが崩しがちな要点のみ列挙する。

- **層の責務を越境しない**: UI層にAPI通信やビジネスロジックを書かない／Services層はfetch/axios等のAPI通信のみを担当しUI・Hooksに依存しない／Utils層はReact非依存の純粋関数のみ。
- **画面単位のColocation**: 画面専用のcomponents/hooks/utils/types/constantsは `app/**/_components` 等その画面のディレクトリ配下に置き、複数画面で再利用するものだけを直下の `components/` `hooks/` 等に上げる。
- **状態管理の使い分け**: サーバー由来のデータ（APIレスポンス・キャッシュ）はTanStack Query、UI状態（モーダル開閉など画面をまたぐ一時状態）はJotai、コンポーネントローカルな状態はuseStateを使う。三者を混同しない。
- **パスエイリアス**: importは相対パスではなく `@/*`（`src/*` を指す）を使う。
- **アイコン**: Figmaのアイコンは Lucide で描かれているため、SVGファイルを書き出さず `lucide-react` のコンポーネントを使う。サイズは `size`、色は `text-*`（塗りは `fill-*` / `fill="currentColor"`）、線幅がデザインと異なる場合は `strokeWidth` と `absoluteStrokeWidth` で指定する。現行の Lucide に同じ形がない場合のみ `src/components/icons/` に `createLucideIcon` で定義する（例: `SparklesPlus`）。`Button` / `buttonVariants` 内のアイコンは子の svg が `size-4` に固定されるため、`className="size-[18px]"` のように `size-` クラスで上書きする。
- 新しいNext.js APIを使う場合は先頭の「This is NOT the Next.js you know」の注意に従い、`node_modules/next/dist/docs/` を確認してから実装する。

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
