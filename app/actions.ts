"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";

/**
 * ログアウトする。リンク（GET）ではなくフォームの POST で呼ぶ
 * （画像タグなどで勝手にログアウトさせられないように）。
 */
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/**
 * 自分の予約をキャンセル（削除）する。
 * 削除の条件に「予約者が自分であること」を含めるので、他人の予約の id を送られても何も消えない。
 */
export async function cancelReservation(formData: FormData) {
  // 権限チェックは毎回サーバー側で行う
  const member = await requireMember();

  const id = String(formData.get("id") ?? "");
  if (!isUuid(id)) {
    return;
  }

  await prisma.reservation.deleteMany({
    where: { id, memberId: member.id },
  });

  revalidatePath("/");
}
