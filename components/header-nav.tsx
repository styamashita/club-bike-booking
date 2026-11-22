import Link from "next/link";
import { getCurrentMember } from "@/lib/auth";

/**
 * ヘッダー右側のリンク。ログインして部員登録済みのときだけ「部車一覧」を出す。
 * 未ログインのログイン画面やプライバシーポリシー、登録前の部員登録画面では何も出さない。
 * Cookie を読むので、layout.tsx で Suspense の中に置く。
 */
export async function HeaderNav() {
  const member = await getCurrentMember();
  if (!member) {
    return null;
  }

  return (
    <nav>
      {/* 押しやすいよう高さは 44px */}
      <Link
        href="/vehicles"
        className="-mr-2 inline-flex h-11 items-center px-2 text-sm text-neutral-600 underline-offset-4 hover:underline"
      >
        部車一覧
      </Link>
    </nav>
  );
}
