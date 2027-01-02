import assert from "node:assert/strict"
import { test } from "node:test"
import { stillWaiting, withoutSaved, type Waiting } from "@/lib/still-waiting"
import { changeTask, isSameCard } from "@/features/dashboard/data/task-fields"
import { previewProvider } from "@/features/preview/data"

type One = Waiting & { key: string; text: string }
const one = (key: string, text: string, before?: string[]): One => ({
  key,
  text,
  before: before && new Set(before),
})
const same = (w: One, row: { text: string }) => w.text === row.text
const keys = (list: One[]) => list.map((w) => w.key)

test("what the server already lists is not shown twice", () => {
  const waiting = [one("a", "hi", ["1"]), one("b", "bye", ["1"])]
  const rows = [
    { id: "1", text: "hi" },
    { id: "2", text: "hi" },
  ]
  assert.deepEqual(keys(stillWaiting(waiting, rows, same)), ["b"])
})

test("an older row that reads the same is not taken for the new one", () => {
  const waiting = [one("a", "ok", ["1"])]
  assert.equal(stillWaiting(waiting, [{ id: "1", text: "ok" }], same), waiting)
})

test("one row stands for one of two alike, also on the next refresh", () => {
  const rows = [{ id: "2", text: "ok" }]
  const left = stillWaiting(
    [one("a", "ok", []), one("b", "ok", [])],
    rows,
    same
  )
  assert.deepEqual(keys(left), ["b"])
  assert.deepEqual(keys(stillWaiting(left, rows, same)), ["b"])
})

test("one saved leaves a failed one that reads the same", () => {
  const failed = one("a", "ok", [])
  const saved = one("b", "ok", [])
  const rows = [{ id: "2", text: "ok" }]
  const left = withoutSaved([failed, saved], saved, rows, same)
  assert.deepEqual(keys(left), ["a"])
  assert.deepEqual(keys(stillWaiting(left, rows, same)), ["a"])
})

test("without a list to compare with, nothing is taken for it", () => {
  const waiting = [one("a", "hi")]
  assert.equal(stillWaiting(waiting, [{ id: "1", text: "hi" }], same), waiting)
})

test("a new card gives way to the saved one", async () => {
  const data = await previewProvider.load("preview")
  const model = data.tasks[0]!
  const fields = { ...model, title: "  Instant card ", files: [] }
  const { task } = changeTask(data, { type: "create", fields })
  const card = { task, fields, before: new Set(data.tasks.map((t) => t.id)) }
  assert.equal(stillWaiting([card], data.tasks, isSameCard).length, 1)
  const answer = [{ ...task, id: "from-server" }, ...data.tasks]
  assert.equal(stillWaiting([card], answer, isSameCard).length, 0)
})
