import assert from "node:assert/strict"
import { test } from "node:test"
import {
  axisTop,
  duePerDay,
  finishedPerDay,
} from "../features/dashboard/widgets/chart-data"
import type { Task } from "../features/dashboard/model"

const task = (fields: Partial<Task>) => fields as Task

test("finished tasks are counted on their day, up to today", () => {
  const at = (day: number) => new Date(2027, 0, day, 12).getTime()
  const days = finishedPerDay(
    [
      task({ done: true, doneAt: at(2) }),
      task({ done: true, doneAt: at(2) }),
      task({ done: true, doneAt: at(1) }),
      task({ done: true }),
      task({ done: false, doneAt: at(1) }),
      task({ done: true, doneAt: new Date(2026, 11, 1).getTime() }),
    ],
    "2027-01-02",
    3
  )
  assert.deepEqual(days, [
    { day: "2026-12-31", count: 0 },
    { day: "2027-01-01", count: 1 },
    { day: "2027-01-02", count: 2 },
  ])
})

test("open tasks are counted on their due day, from today", () => {
  const days = duePerDay(
    [
      task({ done: false, due: "2027-01-01" }),
      task({ done: false, due: "2027-01-02" }),
      task({ done: true, due: "2027-01-03" }),
      task({ done: false, due: "2027-01-03" }),
    ],
    "2027-01-02",
    2
  )
  assert.deepEqual(
    days.map((d) => d.count),
    [1, 1]
  )
})

test("the axis ends at an even number above every value", () => {
  const top = (count: number) => axisTop([{ day: "2027-01-02", count }])
  assert.deepEqual([top(0), top(2), top(3), top(8)], [2, 2, 4, 8])
})
