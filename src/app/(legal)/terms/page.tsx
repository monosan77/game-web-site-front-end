import type { Metadata } from "next";
import { ROUTES } from "@/constants/routes";
import { LEGAL_UPDATED_AT, SITE_NAME } from "@/constants/site";
import { pageMetadata } from "@/lib/seo";
import { LegalDocument, LegalLink, LegalList, LegalSection } from "@/app/(legal)/_components/LegalDocument";

export const metadata: Metadata = pageMetadata({
  title: "利用規約",
  description: "PlayHub をご利用いただくときの約束ごと（禁止事項・ランキングの扱い・免責など）。",
  path: ROUTES.terms,
});

export default function TermsPage() {
  return (
    <LegalDocument title="利用規約" updatedAt={LEGAL_UPDATED_AT}>
      <p>
        この利用規約（以下「本規約」）は、{SITE_NAME}
        （以下「本サービス」）を利用するときの条件を定めるものです。本サービスを利用した時点で、本規約に同意したものとみなします。
      </p>

      <LegalSection title="1. アカウント">
        <LegalList
          items={[
            "スコアの登録・お気に入り・プロフィールを使うには、アカウントの登録（メールアドレス、または Google アカウント）が必要です。ゲーム・ツールは登録しなくても使えます。",
            "登録する情報は、正しいものを入力してください。",
            "パスワードなどのアカウントの情報は、ご自身で管理してください。第三者に使われたことによる損害について、運営者は責任を負いません。",
          ]}
        />
      </LegalSection>

      <LegalSection title="2. 禁止事項">
        <p>本サービスの利用にあたり、次のことをしてはいけません。</p>
        <LegalList
          items={[
            "法令や公序良俗に反すること",
            "プログラムやツールを使って、実際に遊んだ結果ではないスコアを登録すること、その他ランキングの公正さを損なうこと",
            "本サービスのサーバーやネットワークに過剰な負荷をかけること、不正にアクセスすること",
            "他人になりすますこと、他人のアカウントを使うこと",
            "他人を傷つける・差別する・わいせつな内容などを、ニックネームや自己紹介に使うこと",
            "本サービスの運営を妨げること",
            "その他、運営者が不適切と判断すること",
          ]}
        />
      </LegalSection>

      <LegalSection title="3. スコアとランキング">
        <LegalList
          items={[
            "不正に登録されたと運営者が判断したスコアは、予告なく削除することがあります。",
            "ゲームの調整などにあわせて、ランキングをリセット・変更することがあります。",
          ]}
        />
      </LegalSection>

      <LegalSection title="4. 利用の停止・アカウントの削除">
        <p>
          利用者が本規約に違反したときは、予告なく、本サービスの利用を停止したり、アカウントを削除したりすることがあります。
        </p>
      </LegalSection>

      <LegalSection title="5. 本サービスの変更・中断・終了">
        <p>
          運営者は、予告なく、本サービスの内容を変更したり、提供を中断・終了したりすることがあります。これにより利用者に生じた損害について、運営者は責任を負いません。
        </p>
      </LegalSection>

      <LegalSection title="6. 免責">
        <LegalList
          items={[
            "本サービスは、内容の正確さ・完全さ・特定の目的への適合を保証しません。",
            "ツール（割り勘計算・日数計算・和暦の変換など）の結果は、目安としてお使いください。お金の支払いや手続きなど、大切な判断に使うときは、ご自身でも確かめてください。",
            "本サービスの利用によって生じた損害について、運営者の故意または重大な過失による場合を除き、運営者は責任を負いません。",
          ]}
        />
      </LegalSection>

      <LegalSection title="7. 個人情報">
        <p>
          本サービスで取得する個人情報は、<LegalLink href={ROUTES.privacy}>プライバシーポリシー</LegalLink>
          に従って取り扱います。
        </p>
      </LegalSection>

      <LegalSection title="8. 本規約の変更">
        <p>
          運営者は、必要に応じて本規約を変更することがあります。変更した場合は、このページでお知らせし、お知らせしたあとに本サービスを利用した時点で、変更後の規約に同意したものとみなします。
        </p>
      </LegalSection>

      <LegalSection title="9. 準拠法・管轄">
        <p>
          本規約は日本の法律に従って解釈します。本サービスに関して争いが生じたときは、運営者の住所地を管轄する地方裁判所を第一審の専属的合意管轄裁判所とします。
        </p>
      </LegalSection>

      <LegalSection title="10. お問い合わせ">
        <p>
          本規約に関するお問い合わせは、<LegalLink href={ROUTES.contact}>お問い合わせ</LegalLink>からお送りください。
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
