import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export type CurrentUser = {
  /** Supabase の auth.users.id */
  id: string;
  email: string | null;
  /** Google アカウントの名前（部員登録フォームの初期値に使う） */
  googleName: string | null;
};

/**
 * ログイン中のユーザーを返す。未ログインなら null。
 * getClaims() はトークンの署名を検証するので信用してよい（getSession() は使わない）。
 * React の cache で、1回のリクエストの中では1回だけ実行する。
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // ログイン状態はリクエストごとに違うので、ここから先は実際のリクエストが来たときだけ動かす。
  // Supabase の getClaims() は Cookie のセッションを読んだ直後に Date.now() で期限を確かめるため、
  // これがないと Cache Components の事前レンダリング中に Date.now() を使ったというエラーになる
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) {
    return null;
  }

  const { sub, email, user_metadata: metadata } = data.claims;
  const googleName = metadata?.full_name ?? metadata?.name;

  return {
    id: sub,
    email: email ?? null,
    googleName: typeof googleName === "string" ? googleName : null,
  };
});

/**
 * ログイン中のユーザーの部員情報を返す。未ログイン・未登録なら null。
 */
export const getCurrentMember = cache(async () => {
  const user = await getCurrentUser();
  if (!user) {
    return null;
  }
  return prisma.member.findUnique({ where: { authUserId: user.id } });
});

/**
 * 部員だけが使えるページ・Server Action の最初に呼ぶ。
 * 未ログインなら /login、部員登録がまだなら /register へ転送し、部員なら Member を返す。
 */
export async function requireMember() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  const member = await getCurrentMember();
  if (!member) {
    redirect("/register");
  }
  return member;
}
