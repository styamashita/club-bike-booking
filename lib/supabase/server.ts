import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * サーバー側（Server Component・Server Action・Route Handler）で使う Supabase クライアント。
 * Supabase はログイン（Auth）にだけ使う。テーブルの読み書きは Prisma で行う。
 * リクエストごとに作り直すこと（グローバル変数に入れない）。
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Server Component から呼ばれた場合は Cookie を書けないが、
            // セッションの更新は proxy.ts が行うので無視してよい
          }
        },
      },
    },
  );
}
