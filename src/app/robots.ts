import type { MetadataRoute } from "next";

// 一般公開するまではすべてのクローラーを拒否する（doc-repo/02-architecture/system-architecture.md「非公開の仕組み」）。
// 公開時はクロールを許可し、サイトマップを指定する
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      disallow: "/",
    },
  };
}
