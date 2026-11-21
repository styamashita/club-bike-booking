import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Google ログインの戻り先。受け取った code をセッション（Cookie）に交換する。
 * Supabase の公式手順に沿っている。成功したらトップへ、失敗したらログイン画面へ戻す。
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Vercel などロードバランサーの後ろでは、元のホスト名が x-forwarded-host に入る
      const forwardedHost = request.headers.get("x-forwarded-host");
      const isLocalEnv = process.env.NODE_ENV === "development";
      if (isLocalEnv) {
        return NextResponse.redirect(`${origin}/`);
      } else if (forwardedHost) {
        return NextResponse.redirect(`https://${forwardedHost}/`);
      } else {
        return NextResponse.redirect(`${origin}/`);
      }
    }
  }

  return NextResponse.redirect(`${origin}/login?error=1`);
}
