import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RatingStars } from "@/components/rating-stars";
import { buttonClass } from "@/components/styles";
import { FULL_WIDTH_PHOTO_SIZES, VehiclePhoto } from "@/components/vehicle-photo";
import { requireMember } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  categoryAndColor,
  getFeatures,
  getRatingItems,
  vehicleImageSrc,
} from "@/lib/vehicles";

export const metadata: Metadata = {
  title: "部車の紹介 | 部車予約",
};

// 部車の詳細：写真・メーカーと国・年式と価格・評価・特徴・おすすめ・注意書き
export default function VehicleDetailPage({ params }: PageProps<"/vehicles/[slug]">) {
  return (
    <div className="space-y-10">
      {/* ログイン状態を Cookie から読むので Suspense の中で行う */}
      <Suspense fallback={<p className="text-sm text-neutral-500">読み込み中…</p>}>
        <VehicleDetail params={params} />
      </Suspense>
      <BackLink />
    </div>
  );
}

async function VehicleDetail({ params }: Pick<PageProps<"/vehicles/[slug]">, "params">) {
  // 未ログインなら /login、未登録なら /register へ転送される
  await requireMember();
  const { slug } = await params;

  const vehicle = await prisma.vehicle.findUnique({ where: { slug } });

  // 英語の 404 ページではなく、日本語で伝える
  if (!vehicle) {
    return <p className="text-sm text-neutral-600">この部車は見つかりませんでした。</p>;
  }

  const imageSrc = vehicleImageSrc(vehicle.image);
  const subtitle = categoryAndColor(vehicle);
  const ratings = getRatingItems(vehicle.ratings);
  const features = getFeatures(vehicle.features);

  // メーカーは「SCOTT（スコット）」のように読みを添える
  const maker = vehicle.brand
    ? vehicle.brandKana
      ? `${vehicle.brand}（${vehicle.brandKana}）`
      : vehicle.brand
    : vehicle.brandKana;

  // 値があるものだけ表に出す
  const specs = [
    { label: "メーカー", value: maker },
    { label: "国", value: vehicle.country },
    { label: "年式", value: vehicle.year },
    { label: "価格", value: vehicle.price },
  ].filter((spec) => spec.value);

  return (
    <article className="space-y-10">
      <div className="space-y-6">
        {imageSrc && (
          <VehiclePhoto
            src={imageSrc}
            alt={`${vehicle.name}の写真`}
            sizes={FULL_WIDTH_PHOTO_SIZES}
            eager
          />
        )}
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight break-words">{vehicle.name}</h1>
          {vehicle.edition && <p className="text-sm text-neutral-500">{vehicle.edition}</p>}
          {/* 色は文字だけで出す（部車ごとの色分けはしない） */}
          {subtitle && <p className="text-sm text-neutral-600">{subtitle}</p>}
          {!vehicle.isActive && (
            <p className="text-sm text-neutral-500">現在は予約できません</p>
          )}
        </div>

        {/* 予約できる部車だけ、その部車を選んだ状態で予約画面へ（最初の画面に入る位置に置く） */}
        {vehicle.isActive && vehicle.slug && (
          <Link
            href={`/reservations/new?vehicle=${encodeURIComponent(vehicle.slug)}`}
            className={buttonClass.primary}
          >
            この部車を予約する
          </Link>
        )}
      </div>

      {specs.length > 0 && (
        <dl className="divide-y divide-neutral-200 border-y border-neutral-200 text-sm">
          {specs.map((spec) => (
            <div key={spec.label} className="flex gap-4 py-3">
              <dt className="w-16 shrink-0 text-neutral-500">{spec.label}</dt>
              <dd className="min-w-0 tabular-nums">{spec.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {ratings.length > 0 && (
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="font-bold">評価</h2>
            <p className="text-xs text-neutral-500">星3つで十分高い評価、4つは特に優れる</p>
          </div>
          {/* 「名前｜星」の2列。星はどの項目も4つ分なので、列の幅と位置がそろう */}
          <ul className="space-y-3">
            {ratings.map((rating) => (
              <li
                key={rating.key}
                className="grid grid-cols-[1fr_auto] items-center gap-4 text-sm"
              >
                <span className="min-w-0 break-words">{rating.label}</span>
                <RatingStars value={rating.value} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {features.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-bold">特徴</h2>
          <ul className="space-y-6">
            {features.map((feature, index) => (
              <li key={index} className="space-y-1">
                <h3 className="font-medium">{feature.title}</h3>
                {feature.body && (
                  <p className="text-sm leading-relaxed text-neutral-700">{feature.body}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {vehicle.summary && (
        <section className="space-y-4">
          <h2 className="font-bold">おすすめ</h2>
          <p className="text-sm leading-relaxed text-neutral-700">{vehicle.summary}</p>
        </section>
      )}

      {/* 注意書きは、あるときだけ。赤はエラー専用なので、細い枠線で囲んで目立たせる */}
      {vehicle.caution && (
        <section className="space-y-2 rounded-md border border-neutral-300 p-4">
          <h2 className="text-sm font-bold">注意</h2>
          <p className="text-sm leading-relaxed text-neutral-700">{vehicle.caution}</p>
        </section>
      )}
    </article>
  );
}

function BackLink() {
  return (
    <Link
      href="/vehicles"
      className="block py-3 text-center text-sm text-neutral-600 underline-offset-4 hover:underline"
    >
      部車一覧に戻る
    </Link>
  );
}
