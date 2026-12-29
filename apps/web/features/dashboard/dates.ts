import { currentLocale } from "@/lib/i18n"

/**
 * Calendar-day helpers. Days are "YYYY-MM-DD" strings, worked out in UTC so
 * that no time zone can move them: a clock change shortens a local day, and a
 * zone that moves across the date line skips one entirely.
 */
function join(year: number, month: number, date: number): string {
  return [
    String(year).padStart(4, "0"),
    String(month + 1).padStart(2, "0"),
    String(date).padStart(2, "0"),
  ].join("-")
}
const utcDay = (date: Date) =>
  join(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())

/** The start of the day in UTC. Read it with the UTC getters only. */
export function toDate(day: string): Date {
  return new Date(day + "T00:00:00Z")
}
/** The calendar day a moment falls on where the user is. */
export function localDayOf(moment: Date): string {
  return join(moment.getFullYear(), moment.getMonth(), moment.getDate())
}
export function addDays(day: string, count: number): string {
  const date = toDate(day)
  date.setUTCDate(date.getUTCDate() + count)
  return utcDay(date)
}
export function daysBetween(from: string, to: string): number {
  return (toDate(to).getTime() - toDate(from).getTime()) / 86_400_000
}
/** The Monday on or before the given day. */
export function weekStart(day: string): string {
  return addDays(day, -((toDate(day).getUTCDay() + 6) % 7))
}
/** The first of the month that many months away. */
export function addMonths(day: string, count: number): string {
  const date = toDate(day)
  date.setUTCMonth(date.getUTCMonth() + count, 1)
  return utcDay(date)
}
export function formatDay(
  day: string,
  options: Intl.DateTimeFormatOptions
): string {
  return toDate(day).toLocaleDateString(currentLocale(), {
    ...options,
    timeZone: "UTC",
  })
}
