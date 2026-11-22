import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SubmitButton } from "@/components/submit-button";
import { getCurrentUser } from "@/lib/auth";
import { signInWithGoogle } from "./actions";

export const metadata: Metadata = {
  title: "ログイン | 部車予約",
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="space-y-10">
      {/* ログイン済みならトップへ（Cookie を読むので Suspense の中で行う） */}
      <Suspense fallback={null}>
        <RedirectIfLoggedIn />
      </Suspense>

      <div className="space-y-3">
        <h1 className="text-2xl font-bold tracking-tight">ログイン</h1>
        <p className="text-sm leading-relaxed text-neutral-600">
          サイクリング部の部車を予約するアプリです。部員の方は Google
          アカウントでログインしてください。
        </p>
      </div>

      <div className="space-y-4">
        <Suspense fallback={null}>
          <LoginError searchParams={searchParams} />
        </Suspense>
        <form action={signInWithGoogle}>
          <SubmitButton>Google でログイン</SubmitButton>
        </form>
        {/* ログインしなくても見られる。押しやすいよう高さは 44px */}
        <Link
          href="/privacy"
          className="flex h-11 items-center justify-center text-sm text-neutral-600 underline-offset-4 hover:underline"
        >
          プライバシーポリシー
        </Link>
      </div>
    </div>
  );
}

async function RedirectIfLoggedIn() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/");
  }
  return null;
}

async function LoginError({
  searchParams,
}: {
  searchParams: PageProps<"/login">["searchParams"];
}) {
  const { error } = await searchParams;
  if (!error) {
    return null;
  }
  return (
    <p role="alert" className="text-sm text-danger">
      ログインできませんでした。もう一度お試しください。
    </p>
  );
}
