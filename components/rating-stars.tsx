import { Star } from "lucide-react";

// 星は最低3つ並べる（3が通常の最大。4のときは4つ並べて全部塗る）
const MIN_STARS = 3;

/**
 * 評価の星。値の数だけ塗り、3つに満たない分は空の星で埋める（例：1 → ★☆☆、4 → ★★★★）。
 * 色はモノトーン（塗りは neutral-900、空は neutral-300 の線だけ）。黄色やアクセント色は使わない。
 */
export function RatingStars({ value }: { value: number }) {
  const count = Math.max(MIN_STARS, value);

  return (
    <span role="img" aria-label={`星${value}つ`} className="flex items-center gap-0.5">
      {Array.from({ length: count }, (_, index) => (
        <Star
          key={index}
          strokeWidth={1.5}
          className={
            index < value
              ? "size-4 fill-neutral-900 text-neutral-900"
              : "size-4 fill-none text-neutral-300"
          }
        />
      ))}
    </span>
  );
}
