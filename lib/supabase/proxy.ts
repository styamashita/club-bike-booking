import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// ログインしていなくても開けるパス
// - /privacy は Google ログインの本番公開に必要なので公開する
// - /manifest.webmanifest はブラウザが Cookie なしで取りに来るので、転送すると読めなくなる
// - /api/keep-alive は Vercel の Schedules が呼ぶ。ログインではなく CRON_SECRET で認証する
//   （Route Handler の中で確かめ、一致しなければ 401 を返す）
const PUBLIC_PATHS = ["/login", "/auth", "/privacy", "/manifest.webmanifest", "/api/keep-alive"];

function isPublicPath(pathname: string) {
  return PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

/**
 * Supabase のセッション（Cookie）を更新する。Supabase の Next.js 向け公式手順に沿っている。
 * 未ログインで非公開のページに来たら /login へ転送するが、これは念のための転送で、
 * 本当の権限チェックは各ページと Server Action の中で行う。
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });
  // Cookie を書き換えたレスポンスを CDN にキャッシュさせないためのヘッダー
  // （@supabase/ssr は setAll の1回目にだけ渡してくるので、ここに貯めておく）
  const cacheHeaders: Record<string, string> = {};

  // リクエストごとに作る（グローバル変数に入れない）
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
          Object.assign(cacheHeaders, headers);
          Object.entries(cacheHeaders).forEach(([key, value]) =>
            supabaseResponse.headers.set(key, value),
          );
        },
      },
    },
  );

  // 重要：createServerClient と getClaims() の間に処理を書かない（公式の注意）。
  // getClaims() がトークンを検証し、期限切れなら更新して Cookie を書き直す
  const { data } = await supabase.auth.getClaims();
  const isLoggedIn = Boolean(data?.claims);

  if (!isLoggedIn && !isPublicPath(request.nextUrl.pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    const redirectResponse = NextResponse.redirect(url);
    // 別のレスポンスを返すときは、更新された Cookie とヘッダーを必ず写す（公式の注意）
    supabaseResponse.cookies
      .getAll()
      .forEach((cookie) => redirectResponse.cookies.set(cookie));
    Object.entries(cacheHeaders).forEach(([key, value]) =>
      redirectResponse.headers.set(key, value),
    );
    return redirectResponse;
  }

  // 重要：supabaseResponse はそのまま返す（Cookie を落とすとログインが切れる）
  return supabaseResponse;
}
