import type { Metadata } from "next";
import { ROUTES } from "@/constants/routes";
import { LEGAL_UPDATED_AT, SITE_NAME } from "@/constants/site";
import { pageMetadata } from "@/lib/seo";
import { LegalDocument, LegalLink, LegalList, LegalSection } from "@/app/(legal)/_components/LegalDocument";

export const metadata: Metadata = pageMetadata({
  title: "プライバシーポリシー",
  description: "ピコプラで取得する情報と、その利用目的・管理方法・お問い合わせ窓口について。",
  path: ROUTES.privacy,
});

// 集めている情報・外部サービスを変えたら、このページも直す（docs/architecture.md「規約・ポリシー」）
export default function PrivacyPage() {
  return (
    <LegalDocument title="プライバシーポリシー" updatedAt={LEGAL_UPDATED_AT}>
      <p>
        {SITE_NAME}
        （以下「本サービス」）の運営者（以下「運営者」）は、本サービスで取得する利用者の情報を、以下のとおり取り扱います。
      </p>

      <LegalSection title="1. 取得する情報">
        <LegalList
          items={[
            "アカウントを登録したとき：メールアドレス、パスワード（元に戻せない形に変換して保存し、運営者も知ることはできません）、ニックネーム",
            "Google アカウントでログインしたとき：Google から提供されるメールアドレス、名前、プロフィール画像",
            "プロフィールに入力したとき：自己紹介",
            "ログインせずにランキングに登録したとき：入力した名前、スコア、ブラウザごとに作る識別子（個人を特定しない番号）",
            "本サービスを利用したとき：ゲームのスコア、お気に入り、遊んだゲーム・ツールの記録、ゲーム・ツールが開かれた回数（ログインしていない場合も、個人を特定しない回数として記録します）",
            "アクセスしたとき：IP アドレス、ブラウザの種類、閲覧したページなどの情報（障害対応・不正な利用の防止・アクセス解析のため）",
          ]}
        />
      </LegalSection>

      <LegalSection title="2. 利用目的">
        <LegalList
          items={[
            "本サービスの提供（ログイン、スコアの記録、ランキング・お気に入り・プロフィールの表示）",
            "不正なアクセスや、不正なスコアの登録などの防止",
            "お問い合わせへの対応",
            "本サービスの改善のための利用状況の分析（個人を特定しない形で行います）",
            "本サービスに関する重要なお知らせ",
          ]}
        />
      </LegalSection>

      <LegalSection title="3. 公開される情報">
        <p>
          ニックネームとアイコン（Google
          のプロフィール画像）、ログインせずにランキングに登録したときに入力した名前は、ランキングなどで他の利用者にも表示されます。本名など、公開されて困る情報をニックネームや名前に使わないでください。
        </p>
      </LegalSection>

      <LegalSection title="4. Cookie とブラウザへの保存">
        <LegalList
          items={[
            "ログインの状態を保つために Cookie を使います。",
            "ログインしていないときのベストスコアや、ツールの設定（ルーレットの項目など）は、お使いのブラウザの中に保存し、運営者のサーバーには送りません。",
            "ログインせずにランキングに登録するときは、同じブラウザからの登録を1人として扱うための識別子と、前回入力した名前をブラウザに保存します。識別子は、登録するときにだけ運営者のサーバーに送ります。",
            "ブラウザの設定で Cookie や保存したデータを消すことができます。その場合、ログインの状態やブラウザに保存した内容は消えます。",
          ]}
        />
      </LegalSection>

      <LegalSection title="5. アクセス解析（外部への送信）">
        <p>
          本サービスは、利用状況を把握するために Google LLC の「Google アナリティクス」を使います。Google
          アナリティクスは Cookie などを使い、閲覧したページ、利用した端末・ブラウザの情報、おおよその地域などを Google
          に送ります。送られた情報は Google のプライバシーポリシーに従って管理されます。Google LLC
          は米国の事業者で、送られた情報は米国などのサーバーで処理されることがあります。
        </p>
        <LegalList
          items={[
            <>
              Google のプライバシーポリシー：
              <LegalLink href="https://policies.google.com/privacy?hl=ja">policies.google.com/privacy</LegalLink>
            </>,
            <>
              Google アナリティクスの無効化（オプトアウト）：
              <LegalLink href="https://tools.google.com/dlpage/gaoptout?hl=ja">
                Google アナリティクス オプトアウト アドオン
              </LegalLink>
            </>,
          ]}
        />
      </LegalSection>

      <LegalSection title="6. 第三者への提供と、外部への委託">
        <p>
          法令に基づく場合を除き、本人の同意なく、個人情報を第三者に提供しません。本サービスは、データの保管・配信に
          Amazon Web Services（日本国内のデータセンター）を、ログインに Google
          のサービスを使います。これらの事業者には、サービスの提供に必要な範囲で情報の取り扱いを任せています。
        </p>
      </LegalSection>

      <LegalSection title="7. 安全管理">
        <LegalList
          items={[
            "通信はすべて暗号化（HTTPS）しています。",
            "パスワードは元に戻せない形に変換して保存しています。",
            "データを扱えるのは運営者だけに限り、アクセスを制限しています。",
          ]}
        />
      </LegalSection>

      <LegalSection title="8. 保存期間">
        <p>
          アカウントの情報と、スコアなどの利用の記録は、退会（アカウントの削除）するまで保存します。ログインせずにランキングに登録した名前とスコアは、ランキングを提供するあいだ保存します。アクセスの記録は、目的に必要な期間が過ぎたら削除します。
        </p>
      </LegalSection>

      <LegalSection title="9. 退会、開示・訂正・削除などの請求">
        <p>
          <LegalLink href={ROUTES.profile}>プロフィール</LegalLink>
          の画面から、いつでも退会できます。退会すると、アカウントと、スコア・お気に入り・遊んだゲームの記録がすべて削除されます（ランキングからも消えます）。ログインせずに登録した名前・スコアを消したいときは、
          <LegalLink href={ROUTES.contact}>お問い合わせ</LegalLink>
          からご連絡ください。
        </p>
        <p>
          そのほか、ご自身の個人情報の開示・訂正・追加・削除・利用停止・第三者への提供の停止、利用目的の通知をご希望の場合は、
          <LegalLink href={ROUTES.contact}>お問い合わせ</LegalLink>
          からご連絡ください。ご本人であることを確認したうえで、法令に従って対応します。
        </p>
      </LegalSection>

      <LegalSection title="10. 運営者">
        <p>
          本サービスは個人が運営しています。運営者の氏名・住所は、
          <LegalLink href={ROUTES.contact}>お問い合わせ</LegalLink>いただければ遅滞なくお知らせします。
        </p>
      </LegalSection>

      <LegalSection title="11. このポリシーの変更">
        <p>このポリシーは、必要に応じて変更することがあります。変更した場合は、このページでお知らせします。</p>
      </LegalSection>

      <LegalSection title="12. お問い合わせ窓口">
        <p>
          個人情報の取り扱いに関するご質問・ご相談は、<LegalLink href={ROUTES.contact}>お問い合わせ</LegalLink>
          からお送りください。
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
