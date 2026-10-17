import Image from "next/image";

type ProfileAvatarProps = {
  iconUrl: string | null;
  nickname: string;
};

// プロフィールアイコン（96px）。未設定の場合はニックネームの頭文字を表示する
// アイコン変更（カメラボタン）は画像アップロードAPIの実装時に追加する
export function ProfileAvatar({ iconUrl, nickname }: ProfileAvatarProps) {
  return (
    <div
      className="relative flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-3xl shadow-lg"
      style={{ backgroundImage: "linear-gradient(135deg, rgb(81, 162, 255) 0%, rgb(79, 57, 246) 100%)" }}
    >
      {iconUrl ? (
        <Image
          src={iconUrl}
          alt=""
          fill
          sizes="96px"
          // 外部URL（Googleのプロフィール画像等）は remotePatterns 未設定のため最適化せずに表示する
          unoptimized
          referrerPolicy="no-referrer"
          className="object-cover"
        />
      ) : (
        <span aria-hidden className="text-4xl font-bold text-white">
          {Array.from(nickname)[0]}
        </span>
      )}
    </div>
  );
}
