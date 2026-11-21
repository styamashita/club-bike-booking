"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type RegisterState = {
  error: string | null;
  /** エラーのときに入力欄へ戻す表示名 */
  name?: string;
};

const NAME_MAX_LENGTH = 20;

function sha256(value: string) {
  return createHash("sha256").update(value, "utf8").digest();
}

/**
 * 合言葉の表記ゆれをそろえる：NFKC 正規化（全角英数→半角など）→ 前後の空白を除く → 小文字にする。
 * 入力値と CLUB_PASSPHRASE の両方にかけてから比べる。
 */
function normalizePassphrase(value: string) {
  return value.normalize("NFKC").trim().toLowerCase();
}

/**
 * 正規化した合言葉どうしを比べる。
 * 長さの違いで処理時間が変わらないよう、両方を SHA-256 にそろえてから timingSafeEqual で比べる。
 */
function matchesPassphrase(normalizedInput: string, normalizedExpected: string) {
  return timingSafeEqual(sha256(normalizedInput), sha256(normalizedExpected));
}

/**
 * 初回だけの部員登録。表示名と合言葉が正しければ Member を作ってトップへ進む。
 */
export async function registerMember(
  _prevState: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  // 権限チェックは毎回サーバー側で行う
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const existing = await prisma.member.findUnique({
    where: { authUserId: user.id },
    select: { id: true },
  });
  if (existing) {
    redirect("/");
  }

  const name = String(formData.get("name") ?? "").trim();
  const passphrase = String(formData.get("passphrase") ?? "");

  // 絵文字なども1文字として数える
  const nameLength = Array.from(name).length;
  if (nameLength < 1 || nameLength > NAME_MAX_LENGTH) {
    return {
      error: `表示名は1〜${NAME_MAX_LENGTH}文字で入力してください。`,
      name,
    };
  }

  const expected = normalizePassphrase(process.env.CLUB_PASSPHRASE ?? "");
  if (!expected) {
    // 合言葉が設定されていない（空白だけも含む）ときは、誰も登録できないようにする
    console.error("環境変数 CLUB_PASSPHRASE が設定されていません。");
    return {
      error: "現在は登録できません。部の管理者に連絡してください。",
      name,
    };
  }
  if (!matchesPassphrase(normalizePassphrase(passphrase), expected)) {
    return { error: "合言葉が違います。", name };
  }

  if (!user.email) {
    return {
      error: "Google アカウントのメールアドレスを取得できませんでした。",
      name,
    };
  }

  try {
    await prisma.member.create({
      data: { authUserId: user.id, name, email: user.email },
    });
  } catch (error) {
    // 同時に2回送られて、もう片方で登録済みになった場合はそのままトップへ
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      redirect("/");
    }
    throw error;
  }

  redirect("/");
}
