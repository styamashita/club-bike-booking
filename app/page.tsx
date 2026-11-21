import Link from "next/link";
import { Suspense } from "react";
import { CancelButton } from "@/components/cancel-button";
import { buttonClass } from "@/components/styles";
import { requireMember } from "@/lib/auth";
import {
  formatJstDateLabel,
  formatJstPeriod,
  formatJstTime,
  jstDateKey,
  startOfTodayJst,
} from "@/lib/datetime";
import { prisma } from "@/lib/prisma";
import { vehicleHref } from "@/lib/vehicles";
import { cancelReservation, signOut } from "./actions";

// トップページ：今日以降の予約一覧
export default function HomePage() {
  return (
    // ログイン状態を Cookie から読むので Suspense の中で行う
    <Suspense fallback={<p className="text-sm text-neutral-500">読み込み中…</p>}>
      <ReservationList />
    </Suspense>
  );
}

async function ReservationList() {
  // 未ログインなら /login、未登録なら /register へ転送される。
  // new Date() はこの後で使う（Cache Components では Cookie などを読んだ後でないと使えない）
  const member = await requireMember();
  const now = new Date();
  const todayKey = jstDateKey(now);

  // 終了が今日0時（日本時間）以降の予約。利用中の予約や今日終わった予約も含む
  const reservations = await prisma.reservation.findMany({
    where: { endAt: { gte: startOfTodayJst(now) } },
    orderBy: [{ startAt: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      startAt: true,
      endAt: true,
      memo: true,
      memberId: true,
      vehicle: { select: { name: true, slug: true } },
      member: { select: { name: true } },
    },
  });

  // 開始日（日本時間）ごとにまとめる（並び順は開始日時のまま）
  const groups: { key: string; date: Date; items: typeof reservations }[] = [];
  for (const reservation of reservations) {
    const key = jstDateKey(reservation.startAt);
    const last = groups.at(-1);
    if (last?.key === key) {
      last.items.push(reservation);
    } else {
      groups.push({ key, date: reservation.startAt, items: [reservation] });
    }
  }

  return (
    <div className="space-y-12">
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">予約一覧</h1>
        <Link href="/reservations/new" className={buttonClass.primary}>
          予約する
        </Link>
      </div>

      {groups.length === 0 ? (
        <p className="text-sm text-neutral-600">今日以降の予約はまだありません。</p>
      ) : (
        <div className="space-y-10">
          {groups.map((group) => (
            <section key={group.key} className="space-y-2">
              <h2 className="flex items-baseline gap-3 text-sm font-medium text-neutral-500 tabular-nums">
                <span>{formatJstDateLabel(group.date)}</span>
                {group.key === todayKey && <span className="text-accent">今日</span>}
              </h2>
              <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
                {group.items.map((reservation) => {
                  const isMine = reservation.memberId === member.id;
                  const vehicleLink = vehicleHref(reservation.vehicle.slug);
                  // 同じ日のうちに終わるなら時刻だけ、日をまたぐなら日付も付ける
                  const period =
                    jstDateKey(reservation.startAt) === jstDateKey(reservation.endAt)
                      ? `${formatJstTime(reservation.startAt)}〜${formatJstTime(reservation.endAt)}`
                      : formatJstPeriod(reservation.startAt, reservation.endAt);

                  return (
                    <li
                      key={reservation.id}
                      className="flex items-start justify-between gap-4 py-4"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="font-medium">
                          {/* 部車名から詳細ページへ（slug がない部車は文字だけ） */}
                          {vehicleLink ? (
                            <Link
                              href={vehicleLink}
                              className="underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900"
                            >
                              {reservation.vehicle.name}
                            </Link>
                          ) : (
                            reservation.vehicle.name
                          )}
                        </p>
                        <p className="text-sm tabular-nums">{period}</p>
                        <p className="text-sm text-neutral-600">
                          {reservation.member.name}
                          {isMine && <span className="text-neutral-500">（自分）</span>}
                        </p>
                        {reservation.memo && (
                          <p className="text-sm whitespace-pre-wrap break-words text-neutral-500">
                            {reservation.memo}
                          </p>
                        )}
                      </div>

                      {/* キャンセルできるのは自分の予約だけ（サーバー側でも本人か確かめる） */}
                      {isMine && (
                        <form action={cancelReservation}>
                          <input type="hidden" name="id" value={reservation.id} />
                          <CancelButton />
                        </form>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-4 border-t border-neutral-200 pt-6 text-sm text-neutral-600">
        <span className="min-w-0 truncate">{member.name}さんでログイン中</span>
        <form action={signOut}>
          <button
            type="submit"
            className="shrink-0 rounded-md px-2 py-2 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-neutral-900"
          >
            ログアウト
          </button>
        </form>
      </div>
    </div>
  );
}
