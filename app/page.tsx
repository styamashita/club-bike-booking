import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { CancelButton } from "@/components/cancel-button";
import { ReservationSummary } from "@/components/reservation-summary";
import { buttonClass } from "@/components/styles";
import { requireMember } from "@/lib/auth";
import { formatJstDateLabel, groupByJstStartDate, jstDateKey } from "@/lib/datetime";
import { prisma } from "@/lib/prisma";
import { cancelReservation, signOut } from "./actions";

// トップページ：これからの予約と利用中の予約の一覧
export default function HomePage() {
  return (
    // ログイン状態を Cookie から読むので Suspense の中で行う
    <Suspense fallback={<p className="text-sm text-neutral-500">読み込み中…</p>}>
      <ReservationList />
    </Suspense>
  );
}

async function ReservationList() {
  // 未ログインなら /login、未登録なら /register へ転送される
  const member = await requireMember();
  // 今の時刻はリクエストのたびに変わるので、事前レンダリングではなくリクエスト時に取る
  // （Cache Components では new Date() の前に connection() が必要）
  await connection();
  const now = new Date();
  const todayKey = jstDateKey(now);

  // 終了が今より後の予約（これからの予約と利用中の予約）。
  // 終わった予約（終了が今以前）は過去の予約（/history）に出るので、ちょうど重ならない
  const reservations = await prisma.reservation.findMany({
    where: { endAt: { gt: now } },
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
  const groups = groupByJstStartDate(reservations);

  return (
    <div className="space-y-12">
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">予約一覧</h1>
        <div className="space-y-3">
          <Link href="/reservations/new" className={buttonClass.primary}>
            予約する
          </Link>
          <Link href="/calendar" className={buttonClass.secondary}>
            空き状況を見る
          </Link>
        </div>
      </div>

      {/* 一覧のすぐ下から過去の予約へ行けるようにする */}
      <div className="space-y-6">
        {groups.length === 0 ? (
          <p className="text-sm text-neutral-600">これからの予約はまだありません。</p>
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

                    return (
                      <li
                        key={reservation.id}
                        className="flex items-start justify-between gap-4 py-4"
                      >
                        <ReservationSummary
                          vehicle={reservation.vehicle}
                          startAt={reservation.startAt}
                          endAt={reservation.endAt}
                          memberName={reservation.member.name}
                          isMine={isMine}
                          memo={reservation.memo}
                        />

                        {/* キャンセルできるのは自分の予約だけ（サーバー側でも本人か確かめる） */}
                        {/* form 自体を縮ませない（縮むとボタンの文字が縦に折り返す） */}
                        {isMine && (
                          <form action={cancelReservation} className="shrink-0">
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

        <Link
          href="/history"
          className="block py-3 text-center text-sm text-neutral-600 underline-offset-4 hover:underline"
        >
          過去の予約を見る
        </Link>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-neutral-200 pt-6 text-sm text-neutral-600">
        <span className="min-w-0 truncate">{member.name}さんでログイン中</span>
        {/* 押しやすいよう高さは 44px。form ごと縮ませない */}
        <form action={signOut} className="shrink-0">
          <button
            type="submit"
            className="-mr-2 inline-flex h-11 items-center rounded-md px-2 whitespace-nowrap underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-neutral-900"
          >
            ログアウト
          </button>
        </form>
      </div>
    </div>
  );
}
