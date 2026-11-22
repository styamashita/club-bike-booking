import Link from "next/link";
import { getCurrentMember } from "@/lib/auth";

// 押しやすいよう高さは 44px
const linkClass =
  "inline-flex h-11 items-center px-2 text-sm text-neutral-600 underline-offset-4 hover:underline";

/**
 * ヘッダー右側のリンク。ログインして部員登録済みのときだけ「空き状況」「部車一覧」を出す。
 * 未ログインのログイン画面やプライバシーポリシー、登録前の部員登録画面では何も出さない。
 * Cookie を読むので、layout.tsx で Suspense の中に置く。
 */
export async function HeaderNav() {
  const member = await getCurrentMember();
  if (!member) {
    return null;
  }

  return (
    <nav className="-mr-2 flex items-center gap-1">
      <Link href="/calendar" className={linkClass}>
        空き状況
      </Link>
      <Link href="/vehicles" className={linkClass}>
        部車一覧
      </Link>
    </nav>
  );
}
