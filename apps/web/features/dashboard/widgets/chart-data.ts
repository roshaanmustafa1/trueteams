import { addDays, localDayOf } from "../dates"
import type { Task } from "../model"

export type DayCount = { day: string; count: number }

/** So many days in a row, each with how often it occurs in the list. */
function perDay(first: string, length: number, days: string[]): DayCount[] {
  const counts = new Map<string, number>()
  for (const day of days) counts.set(day, (counts.get(day) ?? 0) + 1)
  return Array.from({ length }, (_, index) => {
    const day = addDays(first, index)
    return { day, count: counts.get(day) ?? 0 }
  })
}

/** Tasks finished on each of the last days, up to today. */
export function finishedPerDay(tasks: Task[], today: string, length: number) {
  return perDay(
    addDays(today, 1 - length),
    length,
    tasks.flatMap((t) =>
      t.done && t.doneAt !== undefined ? [localDayOf(new Date(t.doneAt))] : []
    )
  )
}

/** Open tasks due on each of the next days, from today. */
export function duePerDay(tasks: Task[], today: string, length: number) {
  return perDay(
    today,
    length,
    tasks.filter((t) => !t.done).map((t) => t.due)
  )
}

/** The top of the axis: even, so that the line halfway is a whole number. */
export const axisTop = (days: DayCount[]) =>
  Math.max(2, Math.ceil(Math.max(...days.map((d) => d.count)) / 2) * 2)
