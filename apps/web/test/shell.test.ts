import assert from "node:assert/strict"
import { test } from "node:test"
import { shellOf } from "@/features/dashboard/layout/shell-data"
import { changeTask } from "@/features/dashboard/data/task-fields"
import { previewProvider } from "@/features/preview/data"

test("the header changes only when something it shows does", async () => {
  const data = await previewProvider.load("preview")
  const task = data.tasks.find((t) => t.project === "web" && !t.done)!
  const move = (stage: string) => ({
    ...data,
    tasks: changeTask(data, { type: "move", id: task.id, stage }).tasks,
  })
  const before = shellOf(data, "web")
  const other = task.stage === "To do" ? "In progress" : "To do"
  assert.deepEqual(shellOf(move(other), "web"), before)
  assert.ok(shellOf(move("Done"), "web").percent > before.percent)
  assert.equal(before.project?.name, "Website redesign")
  assert.equal(shellOf(data, undefined).project, undefined)
})
