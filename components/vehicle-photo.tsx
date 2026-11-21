import Image from "next/image";

/**
 * 本文の幅いっぱいに出すときの sizes。
 * main は最大 448px（max-w-md）で左右に 24px ずつ余白があるので、本文の幅は最大 400px。
 */
export const FULL_WIDTH_PHOTO_SIZES = "(max-width: 448px) calc(100vw - 48px), 400px";

/**
 * 部車の写真（4:3）。写真がない部車には、このコンポーネント自体を出さない。
 * 区切りは影ではなく 1px の線、角丸は rounded-md にそろえる。
 */
export function VehiclePhoto({
  src,
  alt,
  sizes,
  eager = false,
  className = "",
}: {
  src: string;
  alt: string;
  /** 表示される幅の目安（next/image が適切な大きさの画像を選ぶのに使う） */
  sizes: string;
  /** 画面の一番上に出る写真は先に読み込む */
  eager?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`relative aspect-[4/3] overflow-hidden rounded-md border border-neutral-200 bg-neutral-100 ${className}`}
    >
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        loading={eager ? "eager" : "lazy"}
        className="object-cover"
      />
    </div>
  );
}
