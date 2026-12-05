import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { buttonVariants } from "@/components/ui/Button";
import { ROUTES } from "@/constants/routes";
import { CONTACT_FORM_URL } from "@/constants/site";
import { pageMetadata } from "@/lib/seo";
import { LegalDocument, LegalLink, LegalList, LegalSection } from "@/app/(legal)/_components/LegalDocument";

export const metadata: Metadata = pageMetadata({
  title: "お問い合わせ",
  description: "PlayHub へのご意見・不具合の報告・アカウントの削除・個人情報についてのお問い合わせ窓口です。",
  path: ROUTES.contact,
});

export default function ContactPage() {
  return (
    <LegalDocument title="お問い合わせ">
      <LegalSection title="お問い合わせの方法">
        <p>PlayHub へのお問い合わせは、下のフォームからお送りください。</p>
        {CONTACT_FORM_URL ? (
          <div>
            <a
              href={CONTACT_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ size: "lg", className: "font-bold" })}
            >
              お問い合わせフォームを開く
              <ExternalLink size={15} />
            </a>
          </div>
        ) : (
          <p className="text-muted-foreground">お問い合わせフォームは準備中です。</p>
        )}
      </LegalSection>

      <LegalSection title="受け付けている内容">
        <LegalList
          items={[
            "ゲーム・ツールの不具合の報告",
            "ご意見・ご要望（追加してほしいゲーム・ツールなど）",
            <>
              アカウントの削除（退会）。ログインできる場合は、
              <LegalLink href={ROUTES.profile}>プロフィール</LegalLink>の画面から、ご自身で退会できます
            </>,
            <>
              ご自身の個人情報の開示・訂正・削除・利用停止の請求（
              <LegalLink href={ROUTES.privacy}>プライバシーポリシー</LegalLink>参照）
            </>,
            "運営者の氏名・住所の確認",
          ]}
        />
      </LegalSection>

      <LegalSection title="ご注意">
        <LegalList
          items={[
            "個人で運営しているため、お返事までにお時間をいただくことや、内容によってはお返事できないことがあります。",
            "アカウントや個人情報に関するお問い合わせでは、ご本人の確認のため、登録しているメールアドレスをお知らせください。",
          ]}
        />
      </LegalSection>
    </LegalDocument>
  );
}
