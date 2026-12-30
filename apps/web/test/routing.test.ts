import assert from "node:assert/strict"
import { test } from "node:test"
import { panelFromParams } from "@/features/dashboard/routing"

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
