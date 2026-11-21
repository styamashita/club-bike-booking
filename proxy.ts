import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * 次のパス以外のすべてのリクエストで動かす：
     * - _next/static（静的ファイル）
     * - _next/image（画像の最適化）
     * - favicon.ico
     * - 画像ファイル（.svg .png .jpg .jpeg .gif .webp）
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
