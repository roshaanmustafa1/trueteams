import assert from "node:assert/strict"
import { test } from "node:test"
import { inProject } from "@/features/dashboard/context"
import { panelFromParams, viewUrl } from "@/features/dashboard/routing"

test("a task address can name the part to show, and only a known one", () => {
  const read = (query: string) => panelFromParams(new URLSearchParams(query))
  assert.deepEqual(read("task=1&section=comments"), {
    id: "1",
    edit: false,
    section: "comments",
  })
  assert.deepEqual(read("task=1&section=other"), {
    id: "1",
    edit: false,
    section: undefined,
  })
  assert.equal(read("section=comments"), null)
})

test("an open project stays in the address on every tab", () => {
  Object.assign(globalThis, {
    location: { search: "?project=old&view=Time", hash: "" },
  })
  const read = (view: Parameters<typeof viewUrl>[1]) =>
    Object.fromEntries(new URLSearchParams(viewUrl("w", view, null)))
  assert.deepEqual(read({ project: "p", tab: "Calendar" }), {
    workspace: "w",
    project: "p",
    view: "Calendar",
  })
  assert.deepEqual(read({ project: "p" }), { workspace: "w", project: "p" })
  assert.deepEqual(read("Calendar"), { workspace: "w", view: "Calendar" })
  assert.deepEqual(read("Overview"), { workspace: "w", view: "Overview" })
  assert.deepEqual(read("Kanban board"), { workspace: "w" })
})

test("the board and its tabs always open in a project", () => {
  assert.deepEqual(inProject("Kanban board", "p"), {
    project: "p",
    tab: undefined,
  })
  assert.deepEqual(inProject("Calendar", "p"), {
    project: "p",
    tab: "Calendar",
  })
  assert.deepEqual(inProject({ project: "q" }, "p"), { project: "q" })
  assert.equal(inProject("Documents", "p"), "Documents")
  assert.equal(inProject("Overview", "p"), "Overview")
  assert.equal(inProject("Time", undefined), "Kanban board")
})
