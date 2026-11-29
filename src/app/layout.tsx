import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { HideOnFullscreen } from "@/components/layout/HideOnFullscreen";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { JotaiProvider } from "@/components/providers/JotaiProvider";
import { NavigationTracker } from "@/components/providers/NavigationTracker";
import { LoginModal } from "@/components/auth/LoginModal";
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
  title: "PlayHub",
  description: "ブラウザだけで遊べるパズルゲームと便利なツールを収録したプラットフォーム",
  // 一般公開するまでは検索エンジンに登録させない（doc-repo/02-architecture/system-architecture.md「非公開の仕組み」）。
  // 公開時は robots.ts とあわせて外す
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ja"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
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
          </JotaiProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
