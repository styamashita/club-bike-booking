import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { requireMember } from "@/lib/auth";
import { parseJstDate, startOfTodayJst, toJstDateTimeLocal } from "@/lib/datetime";
import { prisma } from "@/lib/prisma";
import { vehicleHref, vehicleImageSrc } from "@/lib/vehicles";
import { ReservationForm } from "./reservation-form";

export const metadata: Metadata = {
  title: "予約する | 部車予約",
};

const HOUR_MS = 60 * 60 * 1000;

/**
 * 空き状況のマスから来たとき（?date=YYYY-MM-DD）に入れておく日時：その日の 9:00〜18:00。
 * 今日でもう 9:00 を過ぎていれば、開始は次の正時（14:20 なら 15:00）、
 * 終了は「その日の 18:00」と「開始の1時間後」の遅いほう。
 * 日付が不正なときや過去の日付のときは null（何も入れない）。
 */
function initialRangeForDate(dateValue: string, now: Date) {
  const day = parseJstDate(dateValue);
  if (!day || day.getTime() < startOfTodayJst(now).getTime()) {
    return null;
  }
  // 日本時間は UTC と1時間単位でずれるので、UTC で正時に切り上げても日本時間の正時になる
  const nextHour = (Math.floor(now.getTime() / HOUR_MS) + 1) * HOUR_MS;
  const start = Math.max(day.getTime() + 9 * HOUR_MS, nextHour);
  const end = Math.max(day.getTime() + 18 * HOUR_MS, start + HOUR_MS);
  return {
    startAt: toJstDateTimeLocal(new Date(start)),
    endAt: toJstDateTimeLocal(new Date(end)),
  };
}

export default function NewReservationPage({ searchParams }: PageProps<"/reservations/new">) {
  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold tracking-tight">予約する</h1>
        <p className="text-sm leading-relaxed text-neutral-600">
          1回の予約は最長7日までです。
        </p>
      </div>

      {/* ログイン状態を Cookie から読むので Suspense の中で行う */}
      <Suspense fallback={<p className="text-sm text-neutral-500">読み込み中…</p>}>
        <NewReservationContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function NewReservationContent({
  searchParams,
}: Pick<PageProps<"/reservations/new">, "searchParams">) {
  // 未ログインなら /login、未登録なら /register へ転送される
  await requireMember();

  // 部車の詳細ページの「この部車を予約する」や空き状況のマスから来たときは ?vehicle=<slug>、
  // 空き状況のマスから来たときは ?date=YYYY-MM-DD も付いている
  const { vehicle: vehicleParam, date: dateParam } = await searchParams;
  const selectedSlug = typeof vehicleParam === "string" ? vehicleParam : null;

  // isActive が false の部車は選択肢に出さない（サーバー側でも断る）
  const rows = await prisma.vehicle.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, note: true, color: true, image: true, slug: true },
  });

  // 写真のパスと詳細ページの URL は、サーバー側で確かめてからフォームへ渡す
  const vehicles = rows.map((vehicle) => ({
    id: vehicle.id,
    name: vehicle.name,
    note: vehicle.note,
    color: vehicle.color,
    imageSrc: vehicleImageSrc(vehicle.image),
    href: vehicleHref(vehicle.slug),
  }));

  if (vehicles.length === 0) {
    return (
      <div className="space-y-6">
        <p className="text-sm text-neutral-600">予約できる部車がありません。</p>
        <BackLink />
      </div>
    );
  }

  // 予約できる部車の slug と一致したときだけ選んでおく（存在しない・停止中なら何も選ばない）
  const initialVehicleId = selectedSlug
    ? rows.find((vehicle) => vehicle.slug === selectedSlug)?.id
    : undefined;

  // 過去の日時を選びにくくするための目安（最終的なチェックはサーバーで行う）。
  // 今の時刻はリクエスト時に取る（Cache Components では new Date() の前に connection() が必要）
  await connection();
  const now = new Date();
  const minValue = toJstDateTimeLocal(now);
  const initialRange = typeof dateParam === "string" ? initialRangeForDate(dateParam, now) : null;

  return (
    <div className="space-y-4">
      {/* 選ぶ部車や日時が変わったらフォームを作り直す。Cache Components では前に開いたときの
          入力が残るので、そのままだと詳細ページや空き状況で選んだ内容が反映されないため */}
      <ReservationForm
        key={`${initialVehicleId ?? "none"}:${initialRange?.startAt ?? ""}`}
        vehicles={vehicles}
        minValue={minValue}
        initialVehicleId={initialVehicleId}
        initialStartAt={initialRange?.startAt}
        initialEndAt={initialRange?.endAt}
      />
      <BackLink />
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/"
      className="block py-3 text-center text-sm text-neutral-600 underline-offset-4 hover:underline"
    >
      一覧に戻る
    </Link>
  );
}
