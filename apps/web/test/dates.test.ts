import assert from "node:assert/strict"
import { test } from "node:test"
import {
  addDays,
  addMonths,
  daysBetween,
  formatDay,
  localDayOf,
  weekStart,
} from "@/features/dashboard/dates"
import {
  daysLate,
  deadlineOf,
  dueLabel,
  localDay,
  overdueFor,
} from "@/features/dashboard/model"
import { dayChoices, dayLabel, parseDay } from "@/features/kanban/quick-dates"

/** Runs the same checks as if the user were in each of these places. */
function inZones(zones: string[], check: (zone: string) => void) {
  const before = process.env.TZ
  try {
    for (const zone of zones) {
      process.env.TZ = zone
      check(zone)
    }
  } finally {
    if (before === undefined) delete process.env.TZ
    else process.env.TZ = before
  }
}

test("counting days is the same in every time zone, across clock changes", () => {
  inZones(
    ["UTC", "Asia/Karachi", "America/New_York", "Pacific/Auckland"],
    (zone) => {
      for (let i = 0; i < 800; i++) {
        const day = new Date(Date.UTC(2026, 0, 1 + i)).toISOString()
        for (const count of [-31, -1, 1, 7, 30]) {
          const expected = new Date(Date.UTC(2026, 0, 1 + i + count))
          const other = addDays(day.slice(0, 10), count)
          assert.equal(other, expected.toISOString().slice(0, 10), zone)
          assert.equal(daysBetween(day.slice(0, 10), other), count, zone)
        }
      }
    }
  )
})

// Samoa and Tokelau had no 30 December 2011 and Kwajalein no 21 August 1993:
// each moved across the date line. A card's date is still a plain date there.
test("a day the user's own calendar skipped still counts", () => {
  inZones(["Pacific/Apia", "Pacific/Fakaofo", "UTC"], (zone) => {
    assert.equal(addDays("2011-12-29", 1), "2011-12-30", zone)
    assert.equal(addDays("2011-12-31", -1), "2011-12-30", zone)
    assert.equal(addDays("2011-12-30", 0), "2011-12-30", zone)
    assert.equal(daysBetween("2011-12-29", "2011-12-31"), 2, zone)
    assert.equal(weekStart("2011-12-30"), "2011-12-26", zone)
    assert.equal(addMonths("2011-12-30", 1), "2012-01-01", zone)
    assert.equal(
      formatDay("2011-12-30", { month: "short", day: "numeric" }),
      "Dec 30",
      zone
    )
    assert.equal(dayLabel("2011-12-30"), "Fri, Dec 30, 2011", zone)
    assert.equal(dueLabel("2011-12-30"), "Dec 30, 2011", zone)
    assert.equal(parseDay("tomorrow", "2011-12-29"), "2011-12-30", zone)
    assert.equal(parseDay("fri", "2011-12-29"), "2011-12-30", zone)
    assert.equal(parseDay("30", "2011-12-29"), "2011-12-30", zone)
    assert.deepEqual(
      dayChoices("", "2011-12-29").map(({ day }) => day),
      ["2011-12-29", "2011-12-30", "2011-12-30", "2012-01-05"],
      zone
    )
  })
  inZones(["Pacific/Kwajalein", "UTC"], (zone) => {
    assert.equal(addDays("1993-08-20", 1), "1993-08-21", zone)
    assert.equal(dayLabel("1993-08-21"), "Sat, Aug 21, 1993", zone)
  })
})

test("today and its neighbours are named, other days are dated", () => {
  assert.equal(localDay(), localDayOf(new Date()))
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

test("a deadline is near from the day before, then late, until the work is done", () => {
  for (const [offset, near] of [
    [-1, "late"],
    [0, "near"],
    [1, "near"],
    [2, undefined],
  ] as const) {
    const due = localDay(offset)
    assert.equal(deadlineOf({ done: false, due }), near, due)
    assert.equal(deadlineOf({ done: true, due }), undefined, due)
  }
})

test("how long a card is overdue counts from the end of its day here", () => {
  inZones(["UTC", "Asia/Karachi", "America/New_York"], (zone) => {
    const ended = new Date(2026, 11, 11).getTime()
    const after = (minutes: number) =>
      overdueFor("2026-12-10", ended + minutes * 60_000)
    assert.equal(after(-1), "", zone)
    assert.equal(after(0), "1m", zone)
    assert.equal(after(59), "59m", zone)
    assert.equal(after(60), "1h", zone)
    assert.equal(after(23 * 60 + 59), "23h", zone)
    assert.equal(after(24 * 60), "1d", zone)
    assert.equal(after(29 * 24 * 60), "29d", zone)
    assert.equal(after(30 * 24 * 60), "1mo", zone)
    assert.equal(after(400 * 24 * 60), "13mo", zone)
  })
})

test("a finished card is late by the days after its due day here", () => {
  inZones(["UTC", "Asia/Karachi", "America/New_York"], (zone) => {
    const late = (done: boolean, doneAt?: Date) =>
      daysLate({ due: "2026-12-10", done, doneAt: doneAt?.getTime() })
    assert.equal(late(true, new Date(2026, 11, 8)), 0, zone)
    assert.equal(late(true, new Date(2026, 11, 10, 23, 59)), 0, zone)
    assert.equal(late(true, new Date(2026, 11, 11, 0, 1)), 1, zone)
    assert.equal(late(true, new Date(2026, 11, 13, 12)), 3, zone)
    assert.equal(late(false, new Date(2026, 11, 13)), 0, zone)
    assert.equal(late(true), 0, zone)
  })
})
