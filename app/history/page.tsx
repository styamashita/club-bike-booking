import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ReservationSummary } from "@/components/reservation-summary";
import { requireMember } from "@/lib/auth";
import {
  addDays,
  formatJstDateLabel,
  groupByJstStartDate,
  startOfTodayJst,
} from "@/lib/datetime";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "過去の予約 | 部車予約",
};

/** 何日前までさかのぼって表示するか */
const HISTORY_DAYS = 30;

// 過去の予約：昨日以前に終わった予約（直近30日分）。閲覧だけで、キャンセルはできない
export default function HistoryPage() {
  return (
    <div className="space-y-10">
      {/* ログイン状態を Cookie から読むので Suspense の中で行う */}
      <Suspense fallback={<p className="text-sm text-neutral-500">読み込み中…</p>}>
        <HistoryList />
      </Suspense>
      <BackLink />
    </div>
  );
}

async function HistoryList() {
  // 未ログインなら /login、未登録なら /register へ転送される
  const member = await requireMember();
  // 今の時刻はリクエスト時に取る（Cache Components では new Date() の前に connection() が必要）
  await connection();
  const todayStart = startOfTodayJst(new Date());

  // 終了が「今日0時（日本時間）」より前で、その30日前の0時以降の予約。
  // トップの一覧（終了が今日0時以降）とちょうど重ならず、間も空かない
  const reservations = await prisma.reservation.findMany({
    where: { endAt: { gte: addDays(todayStart, -HISTORY_DAYS), lt: todayStart } },
    orderBy: [{ startAt: "desc" }, { createdAt: "desc" }],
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

  // 開始日（日本時間）ごとにまとめる（新しい順のまま）
  const groups = groupByJstStartDate(reservations);

  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold tracking-tight">過去の予約</h1>
        <p className="text-sm text-neutral-600">
          昨日までの{HISTORY_DAYS}日間に終わった予約を、新しい順に表示しています。
        </p>
      </div>

      {groups.length === 0 ? (
        <p className="text-sm text-neutral-600">
          この{HISTORY_DAYS}日間に終わった予約はありません。
        </p>
      ) : (
        <div className="space-y-10">
          {groups.map((group) => (
            <section key={group.key} className="space-y-2">
              <h2 className="text-sm font-medium text-neutral-500 tabular-nums">
                {formatJstDateLabel(group.date)}
              </h2>
              {/* 閲覧だけなので、自分の予約でもキャンセルボタンは出さない */}
              <ul className="divide-y divide-neutral-200 border-y border-neutral-200">
                {group.items.map((reservation) => (
                  <li key={reservation.id} className="py-4">
                    <ReservationSummary
                      vehicle={reservation.vehicle}
                      startAt={reservation.startAt}
                      endAt={reservation.endAt}
                      memberName={reservation.member.name}
                      isMine={reservation.memberId === member.id}
                      memo={reservation.memo}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/"
      className="block py-3 text-center text-sm text-neutral-600 underline-offset-4 hover:underline"
    >
      予約一覧に戻る
    </Link>
  );
}
