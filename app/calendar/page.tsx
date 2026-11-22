import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ReservationSummary } from "@/components/reservation-summary";
import { buttonClass } from "@/components/styles";
import { requireMember } from "@/lib/auth";
import {
  addDays,
  formatJstMonthDay,
  formatJstPeriod,
  formatJstWeekday,
  jstDateKey,
  parseJstDate,
  startOfTodayJst,
} from "@/lib/datetime";
import { prisma } from "@/lib/prisma";
import { vehicleHref } from "@/lib/vehicles";

export const metadata: Metadata = {
  title: "空き状況 | 部車予約",
};

/** 表に並べる日数 */
const DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;
/** 日付1列の幅（px）。Tailwind の w-14 と同じ値にそろえる */
const DAY_WIDTH_PX = 56;
const DAYS_WIDTH_PX = DAY_WIDTH_PX * DAYS;
/** 帯の最小の幅（px）。短い予約もタップできるようにする */
const MIN_BAR_WIDTH_PX = 16;

const navLinkClass =
  "inline-flex h-11 shrink-0 items-center gap-1 rounded-md px-2 text-sm whitespace-nowrap text-neutral-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-neutral-900";

// 空き状況：縦に部車、横に7日間の週の表。予約は開始〜終了の長さの帯で表示する
export default function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold tracking-tight">空き状況</h1>

      {/* ログイン状態を Cookie から読むので Suspense の中で行う */}
      <Suspense fallback={<p className="text-sm text-neutral-500">読み込み中…</p>}>
        <WeekCalendar searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** 「11/22（日）」の形 */
function dayLabel(date: Date) {
  return `${formatJstMonthDay(date)}（${formatJstWeekday(date)}）`;
}

/** 空き状況の URL。始まりが今日なら ?start を付けない */
function calendarHref(start: Date, today: Date) {
  return start.getTime() === today.getTime() ? "/calendar" : `/calendar?start=${jstDateKey(start)}`;
}

/** 空いているマスから開く予約作成画面の URL（slug がない部車は日付だけ渡す） */
function newReservationHref(slug: string | null, date: Date) {
  const params = new URLSearchParams();
  if (slug) params.set("vehicle", slug);
  params.set("date", jstDateKey(date));
  return `/reservations/new?${params.toString()}`;
}

async function WeekCalendar({ searchParams }: Pick<PageProps<"/calendar">, "searchParams">) {
  // 未ログインなら /login、未登録なら /register へ転送される
  const member = await requireMember();
  const { start: startParam } = await searchParams;
  // 今の時刻はリクエスト時に取る（Cache Components では new Date() の前に connection() が必要）
  await connection();
  const today = startOfTodayJst(new Date());

  // ?start=YYYY-MM-DD の日（日本時間の0時）から7日間。今日より前には戻れない
  // （形式が違うときや今日より前のときは今日から）。夏時間がないので1日は24時間で計算する
  const requested = typeof startParam === "string" ? parseJstDate(startParam) : null;
  const weekStart = requested && requested.getTime() > today.getTime() ? requested : today;
  const weekEnd = addDays(weekStart, DAYS);
  const days = Array.from({ length: DAYS }, (_, index) => addDays(weekStart, index));
  const prevStart = addDays(weekStart, -DAYS);
  const canGoBack = weekStart.getTime() > today.getTime();

  const [vehicles, reservations] = await Promise.all([
    // 予約できない部車（isActive が false）も出して、行を薄くする
    prisma.vehicle.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true, isActive: true },
    }),
    // この週に少しでもかかる予約（週の外にはみ出す分は、表の端で切って表示する）
    prisma.reservation.findMany({
      where: { startAt: { lt: weekEnd }, endAt: { gt: weekStart } },
      orderBy: [{ startAt: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        vehicleId: true,
        startAt: true,
        endAt: true,
        memo: true,
        memberId: true,
        member: { select: { name: true } },
      },
    }),
  ]);

  const vehicleById = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));
  const reservationsByVehicle = new Map<string, typeof reservations>();
  for (const reservation of reservations) {
    const list = reservationsByVehicle.get(reservation.vehicleId) ?? [];
    list.push(reservation);
    reservationsByVehicle.set(reservation.vehicleId, list);
  }

  /** 帯の位置と幅（px）。週の始まりからの時間の割合で決め、最小幅でも表からはみ出さないようにする */
  const barPosition = (startAt: Date, endAt: Date) => {
    const start = Math.max(startAt.getTime(), weekStart.getTime());
    const end = Math.min(endAt.getTime(), weekEnd.getTime());
    const pxPerMs = DAYS_WIDTH_PX / (DAYS * DAY_MS);
    const width = Math.max((end - start) * pxPerMs, MIN_BAR_WIDTH_PX);
    const left = Math.min((start - weekStart.getTime()) * pxPerMs, DAYS_WIDTH_PX - width);
    return { left, width };
  };

  return (
    <div className="space-y-6">
      {/* 週の移動。最初の週（今日から）より前には戻れない */}
      <div className="flex items-center justify-between gap-2">
        {canGoBack ? (
          <Link href={calendarHref(prevStart < today ? today : prevStart, today)} className={`-ml-2 ${navLinkClass}`}>
            <ChevronLeft aria-hidden className="size-4" strokeWidth={1.5} />
            前の週
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="-ml-2 inline-flex h-11 shrink-0 items-center gap-1 px-2 text-sm whitespace-nowrap text-neutral-300"
          >
            <ChevronLeft aria-hidden className="size-4" strokeWidth={1.5} />
            前の週
          </span>
        )}
        {/* 曜日は表の見出しにあるので、ここは日付だけにして1行に収める */}
        <p className="min-w-0 text-center text-sm font-medium tabular-nums">
          {formatJstMonthDay(weekStart)}〜{formatJstMonthDay(addDays(weekEnd, -1))}
        </p>
        <Link href={calendarHref(weekEnd, today)} className={`-mr-2 ${navLinkClass}`}>
          次の週
          <ChevronRight aria-hidden className="size-4" strokeWidth={1.5} />
        </Link>
      </div>

      {/* 凡例と使い方。色は部車ごとに分けず、自分の予約だけアクセント色にする */}
      <div className="space-y-2">
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-neutral-600">
          <span className="inline-flex items-center gap-2">
            <span aria-hidden className="h-4 w-6 rounded-md bg-accent" />
            自分の予約
          </span>
          <span className="inline-flex items-center gap-2">
            <span aria-hidden className="h-4 w-6 rounded-md bg-neutral-700" />
            ほかの人の予約
          </span>
        </div>
        <p className="text-xs leading-relaxed text-neutral-500">
          帯をタップすると予約の内容が、空いているところをタップするとその日の予約画面が開きます。
        </p>
      </div>

      {vehicles.length === 0 ? (
        <p className="text-sm text-neutral-600">登録されている部車はありません。</p>
      ) : (
        // スマホでは横にスクロールする。部車名の列は sticky で左に固定する
        <div className="overflow-x-auto border-y border-neutral-200">
          <div className="w-max min-w-full">
            {/* 見出しの行：日付と曜日。今日だけアクセント色 */}
            <div className="flex">
              <div className="sticky left-0 z-20 w-24 shrink-0 border-r border-neutral-200 bg-white" />
              {days.map((day) => {
                const isToday = day.getTime() === today.getTime();
                return (
                  <div
                    key={day.getTime()}
                    className={`w-14 shrink-0 border-r border-neutral-200 py-2 text-center text-xs tabular-nums last:border-r-0 ${
                      isToday ? "font-medium text-accent" : "text-neutral-500"
                    }`}
                  >
                    <span className="block">{formatJstMonthDay(day)}</span>
                    <span className="block">
                      {formatJstWeekday(day)}
                      {isToday && <span className="sr-only">（今日）</span>}
                    </span>
                  </div>
                );
              })}
            </div>

            {vehicles.map((vehicle) => {
              const href = vehicleHref(vehicle.slug);
              const rowReservations = reservationsByVehicle.get(vehicle.id) ?? [];
              const nameClass = `text-xs leading-tight break-words ${
                vehicle.isActive ? "line-clamp-3" : "line-clamp-2 text-neutral-400"
              }`;

              return (
                <div key={vehicle.id} className="flex h-12 border-t border-neutral-200">
                  {/* 部車名（固定の列）。似た名前を見分けられるよう3行まで出す（行の高さ 48px に収まる）。
                      背景が透けないよう、この列には透明度をかけない */}
                  <div className="sticky left-0 z-20 flex w-24 shrink-0 flex-col justify-center border-r border-neutral-200 bg-white px-2">
                    {href ? (
                      <Link
                        href={href}
                        className={`${nameClass} underline decoration-neutral-300 underline-offset-2`}
                      >
                        {vehicle.name}
                      </Link>
                    ) : (
                      <span className={nameClass}>{vehicle.name}</span>
                    )}
                    {!vehicle.isActive && (
                      <span className="text-xs leading-tight text-neutral-400">予約不可</span>
                    )}
                  </div>

                  {/* 日付のマスと帯。予約できない部車は薄くし、マスから予約できないようにする */}
                  <div
                    className={`relative shrink-0 ${vehicle.isActive ? "" : "opacity-40"}`}
                    style={{ width: DAYS_WIDTH_PX }}
                  >
                    {/* 空いているマス：その部車とその日を選んだ状態で予約画面へ。
                        帯はこの上に重ねるので、帯のない部分（一部だけ空いている日も）を押すとここが開く */}
                    <div className="flex h-full">
                      {days.map((day) =>
                        vehicle.isActive ? (
                          <Link
                            key={day.getTime()}
                            href={newReservationHref(vehicle.slug, day)}
                            aria-label={`${vehicle.name} の ${dayLabel(day)}に予約する`}
                            className="block h-full w-14 shrink-0 border-r border-neutral-200 last:border-r-0 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neutral-900"
                          />
                        ) : (
                          <div
                            key={day.getTime()}
                            className="h-full w-14 shrink-0 border-r border-neutral-200 last:border-r-0"
                          />
                        ),
                      )}
                    </div>

                    {/* 予約の帯。タップすると中身（Popover）が開く */}
                    {rowReservations.map((reservation) => {
                      const isMine = reservation.memberId === member.id;
                      const { left, width } = barPosition(reservation.startAt, reservation.endAt);
                      // 週の外にはみ出す側は、続いていることがわかるよう角を丸めない
                      const cutStart = reservation.startAt.getTime() < weekStart.getTime();
                      const cutEnd = reservation.endAt.getTime() > weekEnd.getTime();
                      const who = isMine ? "自分" : `${reservation.member.name}さん`;

                      return (
                        <button
                          key={reservation.id}
                          type="button"
                          popoverTarget={`reservation-${reservation.id}`}
                          aria-label={`${who}の予約 ${formatJstPeriod(reservation.startAt, reservation.endAt)}`}
                          className={`@container absolute top-2 bottom-2 z-10 overflow-hidden rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-neutral-900 ${
                            cutStart ? "rounded-l-none" : ""
                          } ${cutEnd ? "rounded-r-none" : ""} ${isMine ? "bg-accent" : "bg-neutral-700"}`}
                          style={{ left, width }}
                        >
                          {/* 幅に余裕がある帯だけ、予約者名を出す */}
                          <span
                            aria-hidden
                            className="hidden truncate px-1.5 text-xs leading-8 text-white @min-[3rem]:block"
                          >
                            {isMine ? "自分" : reservation.member.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 帯をタップしたときに開く予約の中身。表の外に置く（Popover は最前面に出るので、
          横スクロールの枠に切られない）。影は付けず、1px の枠線で区切る */}
      {reservations.map((reservation) => {
        const id = `reservation-${reservation.id}`;
        const vehicle = vehicleById.get(reservation.vehicleId);
        return (
          <div
            key={reservation.id}
            id={id}
            popover="auto"
            className="m-auto w-[calc(100%-3rem)] max-w-sm rounded-md border border-neutral-300 bg-white p-5 text-neutral-900 backdrop:bg-neutral-900/20"
          >
            <div className="space-y-5">
              <ReservationSummary
                vehicle={vehicle ? { name: vehicle.name, slug: vehicle.slug } : undefined}
                startAt={reservation.startAt}
                endAt={reservation.endAt}
                memberName={reservation.member.name}
                isMine={reservation.memberId === member.id}
                memo={reservation.memo}
                withDate
              />
              <button
                type="button"
                popoverTarget={id}
                popoverTargetAction="hide"
                className={buttonClass.secondary}
              >
                閉じる
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
