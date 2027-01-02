import assert from "node:assert/strict"
import { test } from "node:test"
import { changeTask } from "@/features/dashboard/data/task-fields"
import { previewProvider } from "@/features/preview/data"
import { keepSame } from "@/lib/keep-same"

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

test("data that reads the same stays the same object", async () => {
  const data = copy(await previewProvider.load("preview"))
  assert.equal(keepSame(data, copy(data)), data)
})

test("moving a card gives a new object to that card only", async () => {
  const data = copy(await previewProvider.load("preview"))
  const task = data.tasks.find((t) => t.stage === "To do")!
  const moved = { type: "move", id: task.id, stage: "Done" } as const
  const next = copy({ ...data, tasks: changeTask(data, moved).tasks })
  const kept = keepSame(data, next)
  assert.deepEqual(kept, next)
  assert.equal(kept.projects, data.projects)
  assert.equal(kept.members, data.members)
  const changed = kept.tasks.filter((t) => !data.tasks.includes(t))
  assert.deepEqual(
    changed.map((t) => t.id),
    [task.id]
  )
})

test("removed, added and emptied values are not kept", () => {
  assert.deepEqual(keepSame({ a: 1, b: 2 }, { a: 1 } as object), { a: 1 })
  assert.deepEqual(keepSame({ a: 1 } as object, { a: 1, b: undefined }), {
    a: 1,
    b: undefined,
  })
  assert.deepEqual(keepSame([1, 2], [2, 1]), [2, 1])
  assert.deepEqual(keepSame([1, 2], [1]), [1])
  assert.deepEqual(keepSame<unknown>({ 0: 1 }, [1]), [1])
  assert.equal(keepSame<unknown>({ a: 1 }, null), null)
  assert.deepEqual(keepSame(undefined, [1]), [1])
})
