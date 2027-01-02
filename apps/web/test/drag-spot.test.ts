import assert from "node:assert/strict"
import { test } from "node:test"
import { changeTask, withMoves } from "@/features/dashboard/data/task-fields"
import type { Task } from "@/features/dashboard/model"
import { changesOrder, spotAt } from "@/features/kanban/drag-spot"
import { previewProvider } from "@/features/preview/data"

const slots = [
  { id: "a", top: 0, height: 100 },
  { id: "b", top: 106, height: 40 },
  { id: "c", top: 152, height: 100 },
]
const move = { type: "move", id: "x", stage: "To do" } as const

test("a card lands before the first card whose middle is below it", () => {
  const at = (y: number) => spotAt("x", "To do", slots, y)
  assert.deepEqual(at(-50), { ...move, anchor: "a", after: false })
  assert.deepEqual(at(49), { ...move, anchor: "a", after: false })
  assert.deepEqual(at(51), { ...move, anchor: "b", after: false })
  assert.deepEqual(at(127), { ...move, anchor: "c", after: false })
  assert.deepEqual(at(900), { ...move, anchor: "c", after: true })
})

test("a card dropped on an empty list needs no other card", () => {
  assert.deepEqual(spotAt("x", "To do", [], 10), move)
})

test("only a move that changes something is worth saving", () => {
  const tasks = ["a", "b", "c"].map((id) => ({ id, stage: "To do" })) as Task[]
  const put = (id: string, anchor: string, after: boolean) =>
    changesOrder(tasks, { type: "move", id, stage: "To do", anchor, after })
  assert.equal(put("b", "c", false), false)
  assert.equal(put("b", "a", true), false)
  assert.equal(put("a", "b", true), true)
  assert.equal(put("c", "a", false), true)
  // Alone in its list, or dropped on another one.
  assert.equal(
    changesOrder(tasks.slice(0, 1), { type: "move", id: "a", stage: "To do" }),
    false
  )
  assert.equal(
    changesOrder(tasks, { type: "move", id: "a", stage: "Done" }),
    true
  )
})

test("an older answer does not undo a move still being saved", async () => {
  const data = await previewProvider.load("preview")
  const [a, b] = data.tasks.filter((t) => t.stage === "To do") as [Task, Task]
  const first = { type: "move", id: a.id, stage: "In review" } as const
  const second = { type: "move", id: b.id, stage: "In review" } as const
  const answer = { ...data, tasks: changeTask(data, first).tasks }
  const stageOf = (id: string) =>
    withMoves(answer, [second]).tasks.find((t) => t.id === id)?.stage
  assert.equal(stageOf(a.id), "In review")
  assert.equal(stageOf(b.id), "In review")
  // Once it failed, nothing of it is left.
  assert.equal(withMoves(answer, []), answer)
  assert.equal(withMoves(data, [{ ...first, id: "gone" }]), data)
})
