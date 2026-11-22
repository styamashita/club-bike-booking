import type { Metadata } from "next";
import { Noto_Sans_JP } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { HeaderNav } from "@/components/header-nav";
import "./globals.css";

const notoSansJP = Noto_Sans_JP({
  variable: "--font-noto-sans-jp",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "部車予約",
  description: "サイクリング部の部車を予約するアプリ",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className={`${notoSansJP.variable} h-full antialiased`}>
      <body className="min-h-full">
        <header className="border-b border-neutral-200">
          <div className="mx-auto flex h-14 w-full max-w-md items-center justify-between px-6">
            <Link href="/" className="text-sm font-medium tracking-wide">
              部車予約
            </Link>
            {/* 部員だけに「部車一覧」を出す。ログイン状態を Cookie から読むので Suspense の中で行う
                （読み込み中は何も出さない。左の「部車予約」の位置は変わらない） */}
            <Suspense fallback={null}>
              <HeaderNav />
            </Suspense>
          </div>
        </header>
        <main className="mx-auto w-full max-w-md px-6 py-12">{children}</main>
      </body>
    </html>
  );
}
