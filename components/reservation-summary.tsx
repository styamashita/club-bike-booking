import Link from "next/link";
import { formatJstShortDateTime, formatJstTime, jstDateKey } from "@/lib/datetime";
import { vehicleHref } from "@/lib/vehicles";

type Props = {
  startAt: Date;
  endAt: Date;
  memo: string | null;
  memberName: string;
  /** 自分の予約なら名前に「（自分）」を添える */
  isMine: boolean;
  /** 部車名（部車の詳細ページの中では省く） */
  vehicle?: { name: string; slug: string | null };
  /** 同じ日に終わる予約にも日付を付ける（日付の見出しがない一覧で使う） */
  withDate?: boolean;
};

/**
 * 予約1件の中身（部車・期間・予約者・メモ）。トップの予約一覧・過去の予約・部車の詳細で使う。
 * キャンセルボタンは含めない（出すのはトップの自分の予約だけなので、呼ぶ側で横に置く）。
 */
export function ReservationSummary({
  startAt,
  endAt,
  memo,
  memberName,
  isMine,
  vehicle,
  withDate = false,
}: Props) {
  const vehicleLink = vehicle ? vehicleHref(vehicle.slug) : null;
  // 同じ日のうちに終わるなら終了は時刻だけ、日をまたぐなら終了にも日付を付ける
  const isSameDay = jstDateKey(startAt) === jstDateKey(endAt);

  return (
    // 長い英単語などでも横にはみ出さないよう break-words を付ける
    <div className="min-w-0 space-y-1 break-words">
      {vehicle && (
        <p className="font-medium">
          {/* 部車名から詳細ページへ（slug がない部車は文字だけ） */}
          {vehicleLink ? (
            <Link
              href={vehicleLink}
              className="underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900"
            >
              {vehicle.name}
            </Link>
          ) : (
            vehicle.name
          )}
        </p>
      )}
      {isSameDay ? (
        <p className="text-sm tabular-nums">
          {withDate ? formatJstShortDateTime(startAt) : formatJstTime(startAt)}〜
          {formatJstTime(endAt)}
        </p>
      ) : (
        // 日をまたぐ期間は長いので、変な位置で折り返さないよう開始と終了で行を分ける
        <p className="text-sm tabular-nums">
          <span className="block">{formatJstShortDateTime(startAt)}〜</span>
          <span className="block">{formatJstShortDateTime(endAt)}</span>
        </p>
      )}
      <p className="text-sm text-neutral-600">
        {memberName}
        {isMine && <span className="text-neutral-500">（自分）</span>}
      </p>
      {memo && <p className="text-sm whitespace-pre-wrap text-neutral-500">{memo}</p>}
    </div>
  );
}
