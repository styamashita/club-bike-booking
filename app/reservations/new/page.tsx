import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { requireMember } from "@/lib/auth";
import { toJstDateTimeLocal } from "@/lib/datetime";
import { prisma } from "@/lib/prisma";
import { vehicleHref, vehicleImageSrc } from "@/lib/vehicles";
import { ReservationForm } from "./reservation-form";

export const metadata: Metadata = {
  title: "予約する | 部車予約",
};

export default function NewReservationPage({ searchParams }: PageProps<"/reservations/new">) {
  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold tracking-tight">予約する</h1>
        <p className="text-sm leading-relaxed text-neutral-600">
          時刻は日本時間です。1回の予約は最長7日までです。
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

  // 部車の詳細ページの「この部車を予約する」から来たときは ?vehicle=<slug> が付いている
  const { vehicle: vehicleParam } = await searchParams;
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
  const minValue = toJstDateTimeLocal(new Date());

  return (
    <div className="space-y-4">
      {/* 選ぶ部車が変わったらフォームを作り直す。Cache Components では前に開いたときの
          入力が残るので、そのままだと詳細ページで選んだ部車が反映されないため */}
      <ReservationForm
        key={initialVehicleId ?? "none"}
        vehicles={vehicles}
        minValue={minValue}
        initialVehicleId={initialVehicleId}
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
