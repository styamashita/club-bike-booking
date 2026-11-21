import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireMember } from "@/lib/auth";
import { toJstDateTimeLocal } from "@/lib/datetime";
import { prisma } from "@/lib/prisma";
import { vehicleHref, vehicleImageSrc } from "@/lib/vehicles";
import { ReservationForm } from "./reservation-form";

export const metadata: Metadata = {
  title: "予約する | 部車予約",
};

export default function NewReservationPage() {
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
        <NewReservationContent />
      </Suspense>
    </div>
  );
}

async function NewReservationContent() {
  // 未ログインなら /login、未登録なら /register へ転送される
  await requireMember();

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

  // 過去の日時を選びにくくするための目安（最終的なチェックはサーバーで行う）
  const minValue = toJstDateTimeLocal(new Date());

  return (
    <div className="space-y-4">
      <ReservationForm vehicles={vehicles} minValue={minValue} />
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
