import assert from "node:assert/strict"
import { test } from "node:test"
import { followPointer } from "@/features/kanban/follow-pointer"

function setUp() {
  const page = new EventTarget()
  const copy = { style: { transform: "" } }
  const shown = { copy: undefined as typeof copy | undefined }
  const pointer = followPointer(() => shown.copy ?? null, page)
  const fire = (type: string, clientX: number, clientY: number) =>
    page.dispatchEvent(Object.assign(new Event(type), { clientX, clientY }))
  return { copy, shown, pointer, fire }
}

test("a drop right after a move starts from the latest pointer position", () => {
  const { copy, shown, fire } = setUp()
  fire("dragstart", 100, 50)
  shown.copy = copy
  // All within one frame: nothing here waits for the browser to draw.
  fire("dragover", 200, 60)
  fire("dragover", 430, 80)
  assert.equal(copy.style.transform, "translate(330px, 30px)")
  fire("drop", 440, 85)
  assert.equal(copy.style.transform, "translate(340px, 35px)")
})

test("a copy shown late catches up with the pointer", () => {
  const { copy, shown, pointer, fire } = setUp()
  fire("dragstart", 100, 50)
  fire("dragover", 260, 70)
  shown.copy = copy
  pointer.place()
  assert.equal(copy.style.transform, "translate(160px, 20px)")
})

test("the end of a cancelled drag does not move the card", () => {
  const { copy, shown, pointer, fire } = setUp()
  shown.copy = copy
  fire("dragstart", 10, 10)
  fire("dragover", 30, 30)
  fire("dragend", 0, 0)
  assert.equal(copy.style.transform, "translate(20px, 20px)")
  // A new drag starts from its own point, and nothing is left listening.
  fire("dragstart", 500, 500)
  assert.equal(copy.style.transform, "translate(0px, 0px)")
  pointer.stop()
  fire("dragover", 600, 600)
  assert.equal(copy.style.transform, "translate(0px, 0px)")
})
