import type { Metadata } from "next";
import { Noto_Sans_JP } from "next/font/google";
import Link from "next/link";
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
            {/* ヘッダーは固定部分なので常に出す（未ログインで押した場合は Proxy が /login へ送る）。
                押しやすいよう高さは 44px */}
            <nav>
              <Link
                href="/vehicles"
                className="-mr-2 inline-flex h-11 items-center px-2 text-sm text-neutral-600 underline-offset-4 hover:underline"
              >
                部車一覧
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-md px-6 py-12">{children}</main>
      </body>
    </html>
  );
}
