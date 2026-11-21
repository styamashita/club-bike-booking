"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * ログアウトする。リンク（GET）ではなくフォームの POST で呼ぶ
 * （画像タグなどで勝手にログアウトさせられないように）。
 */
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
