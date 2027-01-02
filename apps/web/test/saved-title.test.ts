import assert from "node:assert/strict"
import test from "node:test"
import { savedTitle } from "../features/dashboard/saved-title"

test("saves that leave no trace on the page are confirmed", () => {
  const preferences = { displayName: "A", muted: [] }
  assert.equal(
    savedTitle({ type: "preferences", preferences }),
    "Changes saved"
  )
  const archive = { type: "archive-project", id: "a" } as const
  assert.equal(savedTitle({ ...archive, archived: true }), "Project archived")
  assert.equal(savedTitle({ ...archive, archived: false }), "Project restored")
})

test("changes that show themselves stay quiet", () => {
  assert.equal(savedTitle({ type: "move", id: "a", stage: "Done" }), undefined)
  assert.equal(savedTitle({ type: "toggle", id: "a" }), undefined)
})
