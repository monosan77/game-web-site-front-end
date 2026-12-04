import type { Metadata } from "next";
import { Breadcrumb } from "@/components/common/Breadcrumb";
import { ProfileView } from "@/app/profile/_components/ProfileView";

// ログインした人だけのページのため、検索結果に載せない
export const metadata: Metadata = {
  title: "プロフィール",
  robots: { index: false, follow: false },
};

// ログインユーザー個人のデータのみを表示するため、中身はすべてクライアントで取得する（docs/architecture.md 7章）
export default function ProfilePage() {
  return (
    <div className="mx-auto flex w-full max-w-[1024px] flex-col gap-4 px-4 pb-[90px] pt-6 sm:px-6 sm:pt-8">
      <Breadcrumb items={[{ label: "プロフィール" }]} />
      <ProfileView />
    </div>
  );
}
