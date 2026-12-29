import assert from "node:assert/strict"
import { test } from "node:test"
import { recoveryScript } from "../lib/recovery-script.mjs"

/** Runs the inline script against just enough of a browser. */
function page(store = new Map()) {
  const listeners = {}
  const state = { reloads: 0, timer: null, shown: [] }
  const body = {
    appendChild(node) {
      node.parentNode = body
      state.shown.push(node)
    },
    removeChild(node) {
      state.shown.splice(state.shown.indexOf(node), 1)
    },
  }
  const element = () => ({
    style: {},
    setAttribute() {},
    appendChild() {},
  })
  new Function(
    "window",
    "document",
    "sessionStorage",
    "location",
    "setTimeout",
    "clearTimeout",
    recoveryScript
  )(
    { addEventListener: (type, run) => (listeners[type] = run) },
    { body, createElement: element, addEventListener() {} },
    {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, value),
    },
    { reload: () => state.reloads++ },
    (run) => (state.timer = run),
    () => (state.timer = null)
  )
  return { state, listeners, store }
}
const oldChunk = {
  target: { tagName: "SCRIPT", src: "https://x/_next/static/chunks/old.js" },
}

test("a missing chunk reloads once, then asks", () => {
  const first = page()
  first.listeners.error(oldChunk)
  assert.equal(first.state.reloads, 1)
  const second = page(first.store)
  second.listeners.error(oldChunk)
  assert.equal(second.state.reloads, 0)
  assert.equal(second.state.shown.length, 1)
})

test("a failed dynamic import counts as a missing chunk", () => {
  const { state, listeners } = page()
  const reason = Object.assign(new Error("x"), { name: "ChunkLoadError" })
  listeners.unhandledrejection({ reason })
  assert.equal(state.reloads, 1)
})

test("other failures are left alone", () => {
  const { state, listeners } = page()
  listeners.error({ target: { tagName: "SCRIPT", src: "https://ads/a.js" } })
  listeners.error({ target: { tagName: "IMG", src: "/_next/image" } })
  listeners.unhandledrejection({ reason: new Error("Failed to fetch") })
  assert.equal(state.reloads, 0)
  assert.equal(state.shown.length, 0)
})

test("a page that never starts offers a reload, until it does start", () => {
  const { state, listeners } = page()
  state.timer()
  assert.equal(state.shown.length, 1)
  listeners["trueteams:ready"]()
  assert.equal(state.shown.length, 0)
})
