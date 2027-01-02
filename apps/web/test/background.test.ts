import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import {
  backgroundKey,
  defaultLooks,
  hexColor,
  parseBackground,
  parseLooks,
  textOver,
  waves,
  wavesText,
} from "../features/dashboard/layout/background"
import { fitted } from "../lib/webp"

test("a saved background is read back, and anything else is the default", () => {
  const id = "0b9f6a52-6f0e-4f43-9d55-1f3b6a4f2c11"
  for (const saved of ["default", id])
    assert.equal(backgroundKey(parseBackground(saved)), saved)
  assert.equal(parseBackground(id).kind, "picture")
  for (const saved of [null, "", "blue", "#e2ebfb#0a1b3d", "../x"])
    assert.equal(parseBackground(saved).kind, "default")
})

test("the look of a picture is read back, and damage has the default", () => {
  const looks = {
    light: { blur: 0, overlay: 100, color: "#02457a", text: "white" },
    dark: { blur: 30, overlay: 0, color: "#ffffff", text: "black" },
  }
  assert.deepEqual(parseLooks(JSON.stringify({ ...looks, version: 2 })), looks)
  for (const saved of [null, "", "default", "null", "[]", "7"])
    assert.deepEqual(parseLooks(saved), defaultLooks)
  const damaged = { blur: 99, overlay: "60", color: "red;", text: "white" }
  assert.deepEqual(parseLooks(JSON.stringify({ light: damaged })), {
    light: { ...defaultLooks.light, text: "white" },
    dark: defaultLooks.dark,
  })
  assert.equal(hexColor(" 02457A"), "#02457a")
  assert.equal(hexColor("#02457"), undefined)
})

test("a text colour saved before there was auto counts only if it was chosen", () => {
  const saved = (version?: number) =>
    JSON.stringify({
      light: { text: "black" },
      dark: { text: "black" },
      version,
    })
  assert.equal(parseLooks(saved()).light.text, "auto")
  assert.equal(parseLooks(saved()).dark.text, "black")
  assert.equal(parseLooks(saved(2)).light.text, "black")
})

test("text on a picture is white on dark and black on bright, overlay included", () => {
  const none = { color: "#000000", overlay: 0 }
  assert.equal(textOver([20, 20, 30], none), "white")
  assert.equal(textOver([240, 240, 235], none), "black")
  assert.equal(textOver([240, 240, 235], { ...none, overlay: 60 }), "white")
  assert.equal(
    textOver([20, 20, 30], { color: "#f7f8fa", overlay: 80 }),
    "black"
  )
})

test("pictures are made to fit a screen and never larger", () => {
  assert.deepEqual(fitted(4000, 3000), { width: 1920, height: 1440 })
  assert.deepEqual(fitted(3000, 6000), { width: 960, height: 1920 })
  assert.deepEqual(fitted(800, 600), { width: 800, height: 600 })
  assert.deepEqual(fitted(9000, 1), { width: 1920, height: 1 })
})

function luminance(hex: string) {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const c = parseInt(hex.slice(at, at + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast between two #rrggbb colours, from 1 to 21. */
function contrast(one: string, two: string) {
  const a = luminance(one)
  const b = luminance(two)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

test("contrast follows WCAG", () => {
  assert.equal(contrast("#000000", "#ffffff"), 21)
  assert.equal(contrast("#777777", "#777777"), 1)
})

function mix(one: string, two: string, part: number) {
  const at = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16)
  return [1, 3, 5].reduce((hex, i) => {
    const value = Math.round(at(one, i) * (1 - part) + at(two, i) * part)
    return hex + value.toString(16).padStart(2, "0")
  }, "#")
}

test("text stays readable on the app's own backgrounds", () => {
  const css = readFileSync(
    new URL("../app/globals.css", import.meta.url),
    "utf8"
  )
  const block = (start: string) => {
    const from = css.indexOf(start)
    assert.ok(from >= 0, start)
    return css.slice(from, css.indexOf("}", from))
  }
  const token = (text: string, name: string) => {
    const value = text.match(new RegExp("--" + name + ": (#[0-9a-f]{6})"))?.[1]
    assert.ok(value, name)
    return value
  }
  const light = block(":root:not(.dark):has([data-dashboard]")
  const dark = block("\n.dark {")
  for (const name of ["ink", "muted-foreground"]) {
    for (const color of [waves.dark.horizon, waves.dark.wave])
      assert.ok(contrast(color, token(dark, name)) >= 4.5, color + " " + name)
  }
  // The deepest shadow the light waves can have, over the page's colour.
  const page = token(light, "canvas")
  const shadow = mix(waves.light.horizon, waves.light.wave, 0.35)
  const deepest = mix(page, shadow, 0.9 * waves.light.opacity)
  assert.ok(contrast(deepest, token(light, "ink")) >= 4.5, deepest)
  assert.ok(contrast(deepest, wavesText) >= 4.5, deepest)
})
