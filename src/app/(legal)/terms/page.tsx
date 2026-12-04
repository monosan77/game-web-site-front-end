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
            "未成年の方は、保護者（法定代理人）の同意を得たうえで本サービスを利用してください。",
            "パスワードなどのアカウントの情報は、ご自身で管理してください。管理が不十分だったことや、第三者に使われたことによって生じた損害について、運営者は責任を負いません（運営者に故意または過失がある場合を除きます）。",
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
          運営者は、予告なく、本サービスの内容を変更したり、提供を中断・終了したりすることがあります。これによって利用者に生じた損害についての運営者の責任は、「8.
          責任の制限」のとおりとします。
        </p>
      </LegalSection>

      <LegalSection title="6. 知的財産権">
        <p>
          本サービスに含まれるプログラム、デザイン、文章、画像などの著作権その他の知的財産権は、運営者または正当な権利者に帰属します。法律で認められる範囲を超えて、無断で複製・転載・改変・配布することを禁じます。
        </p>
      </LegalSection>

      <LegalSection title="7. 保証しないこと">
        <LegalList
          items={[
            "本サービスは、内容の正確さ・完全さ・特定の目的への適合を保証しません。",
            "ツール（割り勘計算・日数計算・和暦の変換など）の結果は、目安としてお使いください。お金の支払いや手続きなど、大切な判断に使うときは、ご自身でも確かめてください。",
            "Google アカウントでのログインなどの外部サービスや、本サービスからリンクしている外部のサイトの不具合・仕様変更によって、本サービスの一部が使えなくなることがあります。",
          ]}
        />
      </LegalSection>

      <LegalSection title="8. 責任の制限">
        <p>
          本サービスに関して利用者に生じた損害について、運営者に故意または重大な過失がある場合は、運営者はその損害を賠償します。それ以外の運営者の過失による場合は、利用者に現実に生じた直接かつ通常の損害の範囲で賠償します。本規約のほかの条項で運営者の責任を負わない・制限すると定めている場合も、この条項に従います。
        </p>
      </LegalSection>

      <LegalSection title="9. 個人情報">
        <p>
          本サービスで取得する個人情報は、<LegalLink href={ROUTES.privacy}>プライバシーポリシー</LegalLink>
          に従って取り扱います。
        </p>
      </LegalSection>

      <LegalSection title="10. 本規約の変更">
        <p>
          運営者は、民法の定型約款の変更の定めに従い、本規約を変更することがあります。変更するときは、変更後の内容と、変更が効力を持つ日を、あらかじめこのページでお知らせします。
        </p>
      </LegalSection>

      <LegalSection title="11. 準拠法・管轄">
        <p>
          本規約は日本の法律に従って解釈します。本サービスに関して争いが生じたときは、訴額に応じて、運営者の住所地を管轄する簡易裁判所または地方裁判所を第一審の専属的合意管轄裁判所とします。
        </p>
      </LegalSection>

      <LegalSection title="12. お問い合わせ">
        <p>
          本規約に関するお問い合わせは、<LegalLink href={ROUTES.contact}>お問い合わせ</LegalLink>からお送りください。
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
