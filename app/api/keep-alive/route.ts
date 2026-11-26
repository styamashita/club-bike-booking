import { createHash, timingSafeEqual } from "node:crypto";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Supabase 無料プランの自動一時停止を防ぐための定期実行の受け口。
 * Vercel の Schedules（vercel.json）が1日3回 GET で呼び、keep_alive の id=1 の行の
 * last_seen_at を今の時刻にする。DB は Prisma で読み書きする（Data API は無効なので supabase-js は使わない）。
 *
 * 認証はログインではなく CRON_SECRET で行う（Proxy の公開パスに入れてある）。
 * Vercel は CRON_SECRET が設定されていると「Authorization: Bearer <CRON_SECRET>」を付けて呼ぶ。
 */

// どのレスポンスもキャッシュさせない
const NO_STORE = { "Cache-Control": "no-store" };

function sha256(value: string) {
  return createHash("sha256").update(value, "utf8").digest();
}

/**
 * Authorization ヘッダーが「Bearer <CRON_SECRET>」と一致するか。
 * CRON_SECRET が空なら常に false。比べるのにかかる時間から推測されないよう、
 * 両方を SHA-256 にそろえてから timingSafeEqual で比べる（部員登録の合言葉と同じ方法）。
 */
function isAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return false;
  }
  const header = request.headers.get("authorization") ?? "";
  return timingSafeEqual(sha256(header), sha256(`Bearer ${secret}`));
}

export async function GET(request: Request) {
  // ビルド時に事前レンダリング（キャッシュ）されないよう、リクエストが来たときだけ動かす
  await connection();

  if (!isAuthorized(request)) {
    return Response.json({ ok: false }, { status: 401, headers: NO_STORE });
  }

  const now = new Date();
  try {
    await prisma.keepAlive.upsert({
      where: { id: 1 },
      create: { id: 1, lastSeenAt: now },
      update: { lastSeenAt: now },
    });
  } catch (error) {
    // 原因は Vercel のログで確かめる（レスポンスには詳しいことを出さない）
    console.error("keep-alive: keep_alive への書き込みに失敗しました", error);
    return Response.json({ ok: false }, { status: 500, headers: NO_STORE });
  }

  return Response.json({ ok: true }, { headers: NO_STORE });
}
