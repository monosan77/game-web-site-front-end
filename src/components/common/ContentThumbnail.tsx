import Image from "next/image";

type ContentThumbnailProps = {
  src: string | null;
  alt: string;
  sizes: string;
  // ファーストビューの主要画像（LCP）の場合に true
  preload?: boolean;
};

// 親要素に relative とサイズを指定して使う
export function ContentThumbnail({ src, alt, sizes, preload = false }: ContentThumbnailProps) {
  if (!src) {
    return (
      <div className="flex size-full items-center justify-center bg-muted text-xs font-medium text-muted-foreground">
        No Image
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      preload={preload}
      // 外部URL（S3等）は remotePatterns 未設定のため最適化せずに表示する
      unoptimized={/^https?:\/\//.test(src)}
      className="object-cover"
    />
  );
}
