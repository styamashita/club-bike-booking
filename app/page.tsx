import { Suspense } from "react";
import { SubmitButton } from "@/components/submit-button";
import { requireMember } from "@/lib/auth";
import { signOut } from "./actions";

// 仮のトップページ。予約一覧は次の作業で作る
export default function HomePage() {
  return (
    // ログイン状態を Cookie から読むので Suspense の中で行う
    <Suspense fallback={<p className="text-sm text-neutral-500">読み込み中…</p>}>
      <Welcome />
    </Suspense>
  );
}

async function Welcome() {
  // 未ログインなら /login、未登録なら /register へ転送される
  const member = await requireMember();

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold tracking-tight">
          ようこそ、{member.name}さん
        </h1>
        <p className="text-sm leading-relaxed text-neutral-600">
          予約の機能はこれから追加します。
        </p>
      </div>

      <form action={signOut}>
        <SubmitButton variant="secondary">ログアウト</SubmitButton>
      </form>
    </div>
  );
}
