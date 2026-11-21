import "server-only";
import type { Prisma } from "@/generated/prisma/client";
// 評価の項目名は vehicles.json の ratingLabels を正とする（定義を1か所にするため）
import vehicleData from "@/prisma/data/vehicles.json";

const ratingLabels: Record<string, string> = vehicleData.ratingLabels;

// 評価は 1〜4（3 が通常の最大、4 は特に優れる）
const RATING_MIN = 1;
const RATING_MAX = 4;

export type RatingItem = { key: string; label: string; value: number };
export type Feature = { title: string; body: string };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * 評価（JSON）を表示用に並べる。並びは ratingLabels の順で、ラベルにない項目は最後にキー名のまま出す。
 * Table Editor で手入力されても画面が壊れないよう、1〜4 の整数でない値は表示しない。
 */
export function getRatingItems(ratings: Prisma.JsonValue | null): RatingItem[] {
  if (!isPlainObject(ratings)) return [];

  const known = Object.keys(ratingLabels).filter((key) => key in ratings);
  const unknown = Object.keys(ratings).filter((key) => !(key in ratingLabels));

  return [...known, ...unknown].flatMap((key) => {
    const value = ratings[key];
    if (
      typeof value !== "number" ||
      !Number.isInteger(value) ||
      value < RATING_MIN ||
      value > RATING_MAX
    ) {
      return [];
    }
    return [{ key, label: ratingLabels[key] ?? key, value }];
  });
}

/** 特徴（JSON）から、title がある項目だけを取り出す */
export function getFeatures(features: Prisma.JsonValue | null): Feature[] {
  if (!Array.isArray(features)) return [];

  return features.flatMap((feature) => {
    if (!isPlainObject(feature) || typeof feature.title !== "string" || !feature.title.trim()) {
      return [];
    }
    return [
      {
        title: feature.title,
        body: typeof feature.body === "string" ? feature.body : "",
      },
    ];
  });
}

/**
 * 写真のパスを next/image に渡せる形か確かめる。
 * public/vehicles/ に置いたファイル（/vehicles/〜）だけを使い、それ以外は「写真なし」として扱う。
 * （next.config.ts の images.localPatterns でも /vehicles/ だけに限っている）
 */
export function vehicleImageSrc(image: string | null): string | null {
  if (!image) return null;
  if (!image.startsWith("/vehicles/") || image.includes("..") || image.includes("?")) {
    return null;
  }
  return image;
}

/** 詳細ページの URL。slug がない部車は詳細ページを持たない */
export function vehicleHref(slug: string | null): string | null {
  return slug ? `/vehicles/${encodeURIComponent(slug)}` : null;
}

/** 「ロードバイク・白×青」のように、種類と色をつなげる（ないものは省く） */
export function categoryAndColor(vehicle: {
  category: string | null;
  color: string | null;
}): string {
  return [vehicle.category, vehicle.color].filter(Boolean).join("・");
}
