"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { requireMember } from "@/lib/auth";
import { formatJstPeriod, parseJstDateTimeLocal } from "@/lib/datetime";
import { prisma } from "@/lib/prisma";
import { isUuid } from "@/lib/validation";

export type ReservationFormValues = {
  vehicleId: string;
  startAt: string;
  endAt: string;
  memo: string;
};

export type ReservationFormState = {
  error: string | null;
  /** エラーのときにフォームへ戻す入力値 */
  values?: ReservationFormValues;
};

/** 1回の予約の最長期間（7日） */
const MAX_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
const MEMO_MAX_LENGTH = 100;

/**
 * 排他制約 reservations_no_overlap に違反したか（同時に2件来て、後の方が弾かれた場合）。
 * Prisma 7 + adapter-pg では P2039 になり、元の SQLSTATE（23P01）が meta に入る。
 */
function isOverlapViolation(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
    return false;
  }
  const driverError = error.meta?.driverAdapterError as
    | { cause?: { code?: string } }
    | undefined;
  return driverError?.cause?.code === "23P01";
}

/**
 * 予約を作る。入力チェック → トランザクションの中で「部車が予約できるか」「重なる予約がないか」を
 * 確かめてから作成する。同時に2件来た場合は DB の排他制約が後の方を弾く。
 */
export async function createReservation(
  _prevState: ReservationFormState,
  formData: FormData,
): Promise<ReservationFormState> {
  // 権限チェックは毎回サーバー側で行う（未ログイン・未登録なら転送される）
  const member = await requireMember();

  const values: ReservationFormValues = {
    vehicleId: String(formData.get("vehicleId") ?? ""),
    startAt: String(formData.get("startAt") ?? ""),
    endAt: String(formData.get("endAt") ?? ""),
    memo: String(formData.get("memo") ?? ""),
  };
  const fail = (error: string): ReservationFormState => ({ error, values });

  // --- 入力チェック ---
  if (!isUuid(values.vehicleId)) {
    return fail("部車を選んでください。");
  }
  if (!values.startAt || !values.endAt) {
    return fail("開始日時と終了日時を入力してください。");
  }
  // フォームの値は日本時間として解釈して UTC の Date にする
  const startAt = parseJstDateTimeLocal(values.startAt);
  const endAt = parseJstDateTimeLocal(values.endAt);
  if (!startAt || !endAt) {
    return fail("日時の形式が正しくありません。");
  }
  if (endAt.getTime() <= startAt.getTime()) {
    return fail("終了日時は開始日時より後にしてください。");
  }
  // 「過去」は分単位で判定する（今の分に始まる予約はできる）
  const currentMinute = Math.floor(Date.now() / 60_000) * 60_000;
  if (startAt.getTime() < currentMinute) {
    return fail("過去の日時は予約できません。");
  }
  if (endAt.getTime() - startAt.getTime() > MAX_DURATION_MS) {
    return fail("1回の予約は最長7日までです。");
  }
  const memo = values.memo.trim();
  if (Array.from(memo).length > MEMO_MAX_LENGTH) {
    return fail(`メモは${MEMO_MAX_LENGTH}文字以内で入力してください。`);
  }

  // --- 確認と作成を同じトランザクションで ---
  let error: string | null;
  try {
    error = await prisma.$transaction(async (tx) => {
      const vehicle = await tx.vehicle.findUnique({
        where: { id: values.vehicleId },
        select: { isActive: true },
      });
      if (!vehicle || !vehicle.isActive) {
        return "この部車は現在予約できません。";
      }

      // 重なり：既存の開始 < 新しい終了 かつ 既存の終了 > 新しい開始
      const overlapping = await tx.reservation.findFirst({
        where: {
          vehicleId: values.vehicleId,
          startAt: { lt: endAt },
          endAt: { gt: startAt },
        },
        orderBy: { startAt: "asc" },
        select: { startAt: true, endAt: true },
      });
      if (overlapping) {
        return `その時間帯はすでに予約があります（${formatJstPeriod(overlapping.startAt, overlapping.endAt)}）。`;
      }

      await tx.reservation.create({
        data: {
          vehicleId: values.vehicleId,
          memberId: member.id,
          startAt,
          endAt,
          memo: memo || null,
        },
      });
      return null;
    });
  } catch (caught) {
    if (!isOverlapViolation(caught)) {
      throw caught;
    }
    // ほぼ同時に送られた別の予約が先に入った
    error = "その時間帯はすでに予約があります。一覧を確認してください。";
  }

  if (error) {
    return fail(error);
  }

  revalidatePath("/");
  redirect("/");
}
