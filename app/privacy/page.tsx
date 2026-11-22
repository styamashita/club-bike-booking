import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "プライバシーポリシー | 部車予約",
};

// プライバシーポリシー：ログインしなくても見られる（Google ログインを本番公開するのに必要）
export default function PrivacyPage() {
  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold tracking-tight">プライバシーポリシー</h1>
        <p className="text-sm leading-relaxed text-neutral-600">
          サイクリング部の部車予約アプリ（以下「このアプリ」）での、利用者の情報の扱いについて説明します。
        </p>
      </div>

      <Section title="取得する情報">
        <ul className="list-disc space-y-1 pl-5">
          <li>Google アカウントの名前とメールアドレス（Google でログインするときに受け取ります）</li>
          <li>部員登録で入力した表示名</li>
          <li>予約の内容（部車・日時・メモ）</li>
        </ul>
      </Section>

      <Section title="使い道">
        <p>
          部車の予約管理のためだけに使います。表示名と予約の内容は、ほかの部員にも予約一覧・過去の予約・空き状況・部車の詳細で表示されます。
        </p>
      </Section>

      <Section title="第三者への提供">
        <p>
          取得した情報を第三者に渡すことはありません。データの保管と処理には、Supabase（データベースとログイン）と
          Vercel（アプリの公開）を利用しています。
        </p>
      </Section>

      <Section title="Cookie">
        <p>ログインの状態を保つために Cookie を使います。</p>
      </Section>

      <Section title="削除の依頼">
        <p>登録した情報や予約の削除を希望する場合は、部の管理者に連絡してください。</p>
      </Section>

      <p className="text-sm text-neutral-500 tabular-nums">制定日：2026年11月22日</p>

      {/* 未ログインで押した場合は Proxy が /login へ送る */}
      <Link
        href="/"
        className="block py-3 text-center text-sm text-neutral-600 underline-offset-4 hover:underline"
      >
        トップに戻る
      </Link>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-bold">{title}</h2>
      <div className="text-sm leading-relaxed text-neutral-700">{children}</div>
    </section>
  );
}
