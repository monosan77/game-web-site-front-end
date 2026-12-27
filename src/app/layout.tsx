import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { HideOnFullscreen } from "@/components/layout/HideOnFullscreen";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { JotaiProvider } from "@/components/providers/JotaiProvider";
import { Analytics } from "@/components/providers/Analytics";
import { AnalyticsOptOutNotice } from "@/components/providers/AnalyticsOptOutNotice";
import { NavigationTracker } from "@/components/providers/NavigationTracker";
import { LoginModal } from "@/components/auth/LoginModal";
import { SITE_DESCRIPTION, SITE_INDEXABLE, SITE_NAME, SITE_URL } from "@/constants/site";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // 正規 URL・共有用の画像などの相対パスを、本番の URL で絶対 URL にする
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME}｜無料で遊べるブラウザゲーム・便利ツール`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  // 一般公開するまでは検索エンジンに登録させない（constants/site.ts の SITE_INDEXABLE で切り替える）
  ...(SITE_INDEXABLE ? {} : { robots: { index: false, follow: false } }),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja" className={`${inter.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <QueryProvider>
          <JotaiProvider>
            <HideOnFullscreen>
              <SiteHeader />
            </HideOnFullscreen>
            <main className="flex flex-1 flex-col">{children}</main>
            <HideOnFullscreen>
              <SiteFooter />
            </HideOnFullscreen>
            <LoginModal />
            <NavigationTracker />
            <Analytics />
            <AnalyticsOptOutNotice />
          </JotaiProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
