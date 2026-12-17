import type { Metadata } from "next";
import { ROUTES } from "@/constants/routes";
import { SITE_NAME } from "@/constants/site";
import { pageMetadata } from "@/lib/seo";
import { LegalDocument, LegalLink, LegalList, LegalSection } from "@/app/(legal)/_components/LegalDocument";

export const metadata: Metadata = pageMetadata({
  title: "ピコプラについて（運営者情報）",
  description:
    "ピコプラは、ブラウザゲームと便利ツールを登録なし・無料で使えるサイトです。サイトの目的・できること・運営者・お問い合わせ先をご案内します。",
  path: ROUTES.about,
});

// サイトの紹介と運営者情報。運営者はハンドルネーム（mono）だけを載せ、氏名・住所は載せない（docs/architecture.md「規約・ポリシー」）
export default function AboutPage() {
  return (
    <LegalDocument title="ピコプラについて">
      <LegalSection title="ピコプラとは">
        <p>
          {SITE_NAME}
          は、2048・マインスイーパー・スネークなどのブラウザゲームと、文字数カウント・ルーレット・割り勘計算などの便利ツールを、登録なし・無料で使えるサイトです。アプリのインストールは不要で、パソコンでもスマホでも、ブラウザを開くだけですぐに遊べます。
        </p>
        <p>
          ちょっとした空き時間に気軽に遊べること、困ったときにすぐ使えることを大切にしています。新しいゲーム・ツールは随時追加しています。
        </p>
      </LegalSection>

      <LegalSection title="できること">
        <LegalList
          items={[
            <>
              <LegalLink href={ROUTES.contents("GAME")}>ゲーム</LegalLink>
              ：パズル・アクション・リズム・ボードゲームなど、短い時間で遊べるゲーム
            </>,
            <>
              <LegalLink href={ROUTES.contents("TOOL")}>ツール</LegalLink>
              ：文字数のカウントや抽選、計算など、日常や仕事でちょっと便利なツール
            </>,
            "ランキング：ゲームが終わったら、名前を入れるだけで参加できます（アカウントは不要）",
            "アカウントを作ると（無料）：スコアの記録、お気に入りの保存",
          ]}
        />
        <p>ゲーム・ツールは、アカウントを作らなくてもすべて使えます。</p>
      </LegalSection>

      <LegalSection title="運営者">
        <LegalList
          items={[
            `サイト名：${SITE_NAME}`,
            "URL：https://pikopla.com",
            "運営者：mono（個人）",
            <>
              連絡先：<LegalLink href={ROUTES.contact}>お問い合わせフォーム</LegalLink>
            </>,
          ]}
        />
        <p>
          運営者の氏名・住所は、<LegalLink href={ROUTES.contact}>お問い合わせ</LegalLink>
          いただければ遅滞なくお知らせします。
        </p>
      </LegalSection>

      <LegalSection title="ご利用にあたって">
        <p>
          ご利用の前に、<LegalLink href={ROUTES.terms}>利用規約</LegalLink>と
          <LegalLink href={ROUTES.privacy}>プライバシーポリシー</LegalLink>
          をお読みください。不具合の報告やご意見・ご要望（追加してほしいゲーム・ツールなど）は、
          <LegalLink href={ROUTES.contact}>お問い合わせ</LegalLink>からお送りください。
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
