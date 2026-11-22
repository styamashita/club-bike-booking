/**
 * 日時の変換と表示（日本時間）。
 * DB には UTC で保存し、画面では日本時間（Asia/Tokyo）で入力・表示する。
 * 日本には夏時間がないので、UTC との差は常に +9 時間として扱う
 * （サーバー（Vercel）は UTC で動くので、サーバーのタイムゾーンには頼らない）。
 */

const TIME_ZONE = "Asia/Tokyo";
const JST_OFFSET = "+09:00";
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** <input type="datetime-local"> の値の形（例：2026-11-22T10:00） */
const DATETIME_LOCAL_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** 日時を日本時間の "YYYY-MM-DDTHH:mm"（datetime-local の値の形）にする */
export function toJstDateTimeLocal(date: Date): string {
  return new Date(date.getTime() + JST_OFFSET_MS).toISOString().slice(0, 16);
}

/**
 * datetime-local の値を「日本時間」として解釈して Date にする。
 * 形式が違うときや、2月30日のような存在しない日時のときは null。
 */
export function parseJstDateTimeLocal(value: string): Date | null {
  if (!DATETIME_LOCAL_PATTERN.test(value)) {
    return null;
  }
  const date = new Date(`${value}:00${JST_OFFSET}`);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  // 存在しない日付は翌月などに繰り越されるので、元の値に戻るかで確かめる
  if (toJstDateTimeLocal(date) !== value) {
    return null;
  }
  return date;
}

/** 日本時間の日付 "YYYY-MM-DD"（日付ごとにまとめるときのキー） */
export function jstDateKey(date: Date): string {
  return toJstDateTimeLocal(date).slice(0, 10);
}

/** 日本時間で「今日」の0時 */
export function startOfTodayJst(now: Date): Date {
  return new Date(`${jstDateKey(now)}T00:00:00${JST_OFFSET}`);
}

/**
 * "YYYY-MM-DD" を日本時間のその日の0時として Date にする（URL の ?start= や ?date= に使う）。
 * 形式が違うときや、存在しない日付のときは null。
 */
export function parseJstDate(value: string): Date | null {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? parseJstDateTimeLocal(`${value}T00:00`) : null;
}

/** 日数をずらした日時（夏時間がないので、1日は常に24時間として足し引きしてよい） */
export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

/**
 * 予約を開始日（日本時間）ごとにまとめる。並び順は渡した順のまま。
 * 例：[{ key: "2026-11-22", date: 開始日時, items: [...] }, ...]
 */
export function groupByJstStartDate<T extends { startAt: Date }>(
  items: T[],
): { key: string; date: Date; items: T[] }[] {
  const groups: { key: string; date: Date; items: T[] }[] = [];
  for (const item of items) {
    const key = jstDateKey(item.startAt);
    const last = groups.at(-1);
    if (last?.key === key) {
      last.items.push(item);
    } else {
      groups.push({ key, date: item.startAt, items: [item] });
    }
  }
  return groups;
}

const dateFormatter = new Intl.DateTimeFormat("ja-JP", {
  timeZone: TIME_ZONE,
  month: "numeric",
  day: "numeric",
  weekday: "short",
});

const timeFormatter = new Intl.DateTimeFormat("ja-JP", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function jstDateParts(date: Date) {
  const parts = dateFormatter.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return { month: get("month"), day: get("day"), weekday: get("weekday") };
}

/** 例：11月22日（日） */
export function formatJstDateLabel(date: Date): string {
  const { month, day, weekday } = jstDateParts(date);
  return `${month}月${day}日（${weekday}）`;
}

/** 例：11/22 */
export function formatJstMonthDay(date: Date): string {
  const { month, day } = jstDateParts(date);
  return `${month}/${day}`;
}

/** 曜日。例：日 */
export function formatJstWeekday(date: Date): string {
  return jstDateParts(date).weekday;
}

/** 例：09:00 */
export function formatJstTime(date: Date): string {
  return timeFormatter.format(date);
}

/** 例：11/24（火）18:00 */
export function formatJstShortDateTime(date: Date): string {
  const { month, day, weekday } = jstDateParts(date);
  return `${month}/${day}（${weekday}）${formatJstTime(date)}`;
}

/**
 * 期間。例：11/22（日）10:00〜12:00
 * 日をまたぐときは終了にも日付を付ける。例：11/22（日）10:00〜11/24（火）18:00
 */
export function formatJstPeriod(start: Date, end: Date): string {
  const endText =
    jstDateKey(start) === jstDateKey(end)
      ? formatJstTime(end)
      : formatJstShortDateTime(end);
  return `${formatJstShortDateTime(start)}〜${endText}`;
}
