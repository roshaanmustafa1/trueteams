import assert from "node:assert/strict"
import { after, before, beforeEach, test } from "node:test"
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { useObjectUrl } from "@/hooks/use-object-url"

// The component under test draws nothing, so React needs only a stand-in for
// the page: enough to attach its listeners and mount into.
const page = {
  nodeType: 9,
  nodeName: "#document",
  addEventListener() {},
  removeEventListener() {},
  activeElement: null,
}
const box = () => ({
  nodeType: 1,
  nodeName: "DIV",
  tagName: "DIV",
  namespaceURI: "http://www.w3.org/1999/xhtml",
  ownerDocument: page,
  textContent: "",
  addEventListener() {},
  removeEventListener() {},
})
const saved = { create: URL.createObjectURL, revoke: URL.revokeObjectURL }
const live = new Set<string>()
let made = 0

before(() => {
  Object.assign(globalThis, {
    IS_REACT_ACT_ENVIRONMENT: true,
    window: globalThis,
    document: page,
    HTMLIFrameElement: class {},
  })
  URL.createObjectURL = () => {
    const url = "blob:" + ++made
    live.add(url)
    return url
  }
  URL.revokeObjectURL = (url) => void live.delete(url)
})
after(() => {
  URL.createObjectURL = saved.create
  URL.revokeObjectURL = saved.revoke
})

type Shown = ReturnType<typeof useObjectUrl>
type Load = () => Promise<Blob>
let shown: Shown[]
let root: Root

function Probe({ load }: { load: Load | null }) {
  const value = useObjectUrl(load)
  shown.push(value)
  return null
}
/** Switches request, and returns what every render since then showed. */
async function show(load: Load | null) {
  shown = []
  await act(async () => root.render(createElement(Probe, { load })))
  return shown
}
/** A request that waits until the test answers it. */
function request() {
  const { promise, resolve, reject } = Promise.withResolvers<Blob>()
  return {
    load: () => promise,
    answer: () => act(async () => resolve(new Blob(["x"]))),
    fail: () => act(async () => reject(new Error("offline"))),
  }
}
const nothing: Shown = { url: undefined, failed: false }

beforeEach(() => {
  live.clear()
  made = 0
  shown = []
  root = createRoot(box() as unknown as HTMLElement)
})

test("a new request never shows the last one's file", async () => {
  const [first, second] = [request(), request()]
  assert.deepEqual((await show(first.load)).at(-1), nothing)
  await first.answer()
  assert.deepEqual(shown.at(-1), { url: "blob:1", failed: false })

  for (const value of await show(second.load)) assert.deepEqual(value, nothing)
  assert.equal(live.size, 0, "the old address is released")

  await second.answer()
  assert.deepEqual(shown.at(-1), { url: "blob:2", failed: false })
  await act(async () => root.unmount())
  assert.equal(live.size, 0, "nothing is held after unmounting")
})

test("a new request never shows the last one's error", async () => {
  const [first, second] = [request(), request()]
  await show(first.load)
  await first.fail()
  assert.deepEqual(shown.at(-1), { url: undefined, failed: true })

  for (const value of await show(second.load)) assert.deepEqual(value, nothing)
  await second.answer()
  assert.deepEqual(shown.at(-1), { url: "blob:1", failed: false })
  await act(async () => root.unmount())
})

test("a late answer to an old request is ignored", async () => {
  const [first, second] = [request(), request()]
  await show(first.load)
  await show(second.load)
  await second.answer()
  await first.answer()
  assert.deepEqual(shown.at(-1), { url: "blob:1", failed: false })
  assert.deepEqual([...live], ["blob:1"])
  await act(async () => root.unmount())
})

test("going back to an earlier request does not revive its address", async () => {
  const first = request()
  await show(first.load)
  await first.answer()
  assert.deepEqual((await show(null)).at(-1), nothing)
  const [again] = await show(first.load)
  assert.deepEqual(again, nothing)
  assert.deepEqual(shown.at(-1), { url: "blob:2", failed: false })
  assert.deepEqual([...live], ["blob:2"])
  await act(async () => root.unmount())
})
