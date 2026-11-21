"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Google ログインを始める。Supabase が用意した Google の画面へ転送する。
 * ログイン後は /auth/callback に戻ってくる。
 */
export async function signInWithGoogle() {
  // 戻り先は、このリクエストを送ってきたサイトの origin（localhost / 本番を自動で切り替える）。
  // Supabase 側でも Redirect URLs に登録した URL しか許可されない
  const origin = (await headers()).get("origin");
  if (!origin) {
    redirect("/login?error=1");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback` },
  });

  if (error || !data.url) {
    redirect("/login?error=1");
  }
  redirect(data.url);
}
