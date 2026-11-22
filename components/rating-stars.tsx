import { Star } from "lucide-react";

// 評価は 1〜4。どの項目も4つ分の枠で表示して、星の列の幅をそろえる
const STAR_SLOTS = 4;

/**
 * 評価の星。常に4つ並べ、値の数だけ塗り、残りは空の星にする（例：1 → ★☆☆☆、3 → ★★★☆）。
 * 色はモノトーン（塗りは neutral-900、空は neutral-300 の線だけ）。黄色やアクセント色は使わない。
 */
export function RatingStars({ value }: { value: number }) {
  return (
    <span
      role="img"
      aria-label={`星${STAR_SLOTS}つ中${value}つ`}
      className="flex shrink-0 items-center gap-0.5"
    >
      {Array.from({ length: STAR_SLOTS }, (_, index) => (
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
