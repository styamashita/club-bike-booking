import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FULL_WIDTH_PHOTO_SIZES, VehiclePhoto } from "@/components/vehicle-photo";
import { requireMember } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { categoryAndColor, vehicleHref, vehicleImageSrc } from "@/lib/vehicles";

export const metadata: Metadata = {
  title: "部車一覧 | 部車予約",
};

// 部車一覧：写真・名前・種類・色。タップすると詳細ページへ
export default function VehiclesPage() {
  return (
    <div className="space-y-10">
      <h1 className="text-2xl font-bold tracking-tight">部車一覧</h1>

      {/* ログイン状態を Cookie から読むので Suspense の中で行う */}
      <Suspense fallback={<p className="text-sm text-neutral-500">読み込み中…</p>}>
        <VehicleList />
      </Suspense>
    </div>
  );
}

async function VehicleList() {
  // 未ログインなら /login、未登録なら /register へ転送される
  await requireMember();

  // 予約できない部車（isActive が false）も出して、その旨を添える
  const vehicles = await prisma.vehicle.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      slug: true,
      name: true,
      category: true,
      color: true,
      image: true,
      isActive: true,
    },
  });

  if (vehicles.length === 0) {
    return <p className="text-sm text-neutral-600">登録されている部車はありません。</p>;
  }

  return (
    <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
      {vehicles.map((vehicle) => {
        const href = vehicleHref(vehicle.slug);
        const imageSrc = vehicleImageSrc(vehicle.image);
        const subtitle = categoryAndColor(vehicle);

        const content = (
          <>
            {imageSrc && (
              <VehiclePhoto
                src={imageSrc}
                alt={`${vehicle.name}の写真`}
                sizes={FULL_WIDTH_PHOTO_SIZES}
              />
            )}
            <div className="space-y-1 break-words">
              <p className="font-medium">{vehicle.name}</p>
              {/* 色は文字だけで出す（部車ごとの色分けはしない） */}
              {subtitle && <p className="text-sm text-neutral-600">{subtitle}</p>}
              {!vehicle.isActive && (
                <p className="text-sm text-neutral-500">現在は予約できません</p>
              )}
            </div>
          </>
        );

        return (
          <li key={vehicle.id}>
            {/* slug がない部車は詳細ページがないので、リンクにしない */}
            {href ? (
              <Link
                href={href}
                className="block space-y-4 py-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900"
              >
                {content}
              </Link>
            ) : (
              <div className="space-y-4 py-6">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
