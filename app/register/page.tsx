import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentMember, getCurrentUser } from "@/lib/auth";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = {
  title: "部員登録 | 部車予約",
};

export default function RegisterPage() {
  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold tracking-tight">部員登録</h1>
        <p className="text-sm leading-relaxed text-neutral-600">
          はじめての方は、表示名と部の合言葉を入力してください。表示名は予約一覧に表示されます。
        </p>
      </div>

      {/* ログイン状態を Cookie から読むので Suspense の中で行う */}
      <Suspense fallback={<p className="text-sm text-neutral-500">読み込み中…</p>}>
        <RegisterContent />
      </Suspense>
    </div>
  );
}

async function RegisterContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  const member = await getCurrentMember();
  if (member) {
    redirect("/");
  }
  return <RegisterForm defaultName={user.googleName ?? ""} />;
}
