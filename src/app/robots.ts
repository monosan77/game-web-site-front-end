import type { MetadataRoute } from "next";
import { SITE_INDEXABLE, SITE_URL } from "@/constants/site";

// 一般公開するまではすべてのクローラーを拒否する（constants/site.ts の SITE_INDEXABLE で切り替える）。
// 公開後は、ログインした人だけのページと API を除いてクロールを許可し、サイトマップを伝える
export default function robots(): MetadataRoute.Robots {
  if (!SITE_INDEXABLE) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/favorites", "/profile"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
