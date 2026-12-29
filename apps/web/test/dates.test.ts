import assert from "node:assert/strict"
import { test } from "node:test"
import { addDays, toDate, toDay } from "@/features/dashboard/dates"
import { dueLabel, localDay } from "@/features/dashboard/model"
import { dayLabel, parseDay } from "@/features/kanban/quick-dates"

const zones = ["UTC", "Asia/Karachi", "America/New_York", "Pacific/Auckland"]

/** How the board editor counted days before it shared the calendar's helper. */
function utcAddDays(day: string, count: number) {
  const date = new Date(day + "T00:00:00Z")
  date.setUTCDate(date.getUTCDate() + count)
  return date.toISOString().slice(0, 10)
}

test("adding days is the same in every time zone, across clock changes", () => {
  const before = process.env.TZ
  try {
    for (const zone of zones) {
      process.env.TZ = zone
      let day = "2026-01-01"
      for (let i = 0; i < 800; i++) {
        assert.equal(toDay(toDate(day)), day, zone)
        for (const count of [-31, -1, 1, 7, 30])
          assert.equal(addDays(day, count), utcAddDays(day, count), zone)
        day = utcAddDays(day, 1)
      }
    }
  } finally {
    if (before === undefined) delete process.env.TZ
    else process.env.TZ = before
  }
})

test("today and its neighbours are named, other days are dated", () => {
  assert.equal(localDay(), toDay(new Date()))
  assert.equal(localDay(3), addDays(localDay(), 3))
  assert.equal(dueLabel(localDay()), "Today")
  assert.equal(dueLabel(localDay(1)), "Tomorrow")
  assert.equal(dueLabel("2020-03-05"), "Mar 5, 2020")
  assert.equal(dayLabel("2020-03-05"), "Thu, Mar 5, 2020")
})

test("typed dates are understood", () => {
  const today = "2026-12-29" // a Tuesday
  const cases: [string, string | null][] = [
    ["today", "2026-12-29"],
    ["kal", "2026-12-30"],
    ["+3", "2027-01-01"],
    ["tue", "2027-01-05"],
    ["28 dec", "2026-12-28"],
    ["28/2", "2027-02-28"],
    ["31", "2026-12-31"],
    ["31 apr", null],
    ["soon", null],
  ]
  for (const [text, day] of cases) assert.equal(parseDay(text, today), day)
})
