import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import {
  existsSync,
  linkSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { test } from "node:test"
import { GENERATED, clean, measure, report } from "./storage.mjs"

/** A throwaway Git project beside a folder that must survive. */
function project(t) {
  const base = mkdtempSync(join(tmpdir(), "trueteams-storage-"))
  t.after(() => rmSync(base, { recursive: true, force: true }))
  const root = join(base, "project")
  const write = (path, size = 10) => {
    mkdirSync(dirname(join(base, path)), { recursive: true })
    writeFileSync(join(base, path), "x".repeat(size))
  }
  write("outside/keep.txt")
  write("project/apps/web/app/page.tsx")
  write("project/apps/api/.env")
  execFileSync("git", ["init", "-q"], { cwd: root })
  const lines = []
  return {
    base,
    root,
    write,
    lines,
    clean: (options) => clean(root, { ...options, log: (l) => lines.push(l) }),
    has: (path) => existsSync(join(base, path)),
  }
}

test("a preview removes nothing", (t) => {
  const p = project(t)
  p.write("project/apps/web/.next/server/a.js")
  assert.equal(p.clean({ dryRun: true }), true)
  assert.ok(p.has("project/apps/web/.next/server/a.js"))
  assert.match(p.lines.join("\n"), /would remove {2}apps\/web\/\.next/)
})

test("only generated paths are removed", (t) => {
  const p = project(t)
  p.write("project/.turbo/cache/a.tar.zst")
  p.write("project/apps/web/.next/server/a.js")
  p.write("project/deploy-output/release/web/server.js")
  p.write("project/deploy-output/by-hand.zip")
  p.write("project/node_modules/a/index.js")
  assert.equal(p.clean(), true)
  for (const gone of [".turbo", "apps/web/.next", "deploy-output/release"])
    assert.ok(!p.has("project/" + gone), gone)
  for (const kept of [
    "apps/web/app/page.tsx",
    "apps/api/.env",
    "deploy-output/by-hand.zip",
    "node_modules/a/index.js",
  ])
    assert.ok(p.has("project/" + kept), kept)
})

test("a junction inside a generated folder is not followed", (t) => {
  const p = project(t)
  p.write("project/apps/web/.next/server/a.js")
  symlinkSync(
    join(p.base, "outside"),
    join(p.root, "apps/web/.next/server/link"),
    "junction"
  )
  assert.equal(measure(join(p.root, "apps/web/.next")).files, 1)
  assert.equal(p.clean(), true)
  assert.ok(!p.has("project/apps/web/.next"))
  assert.ok(p.has("outside/keep.txt"))
})

test("a generated path or parent that is itself a junction is kept", (t) => {
  const p = project(t)
  p.write("outside/release/keep.txt")
  symlinkSync(join(p.base, "outside"), join(p.root, ".turbo"), "junction")
  symlinkSync(
    join(p.base, "outside"),
    join(p.root, "deploy-output"),
    "junction"
  )
  assert.equal(p.clean(), false)
  assert.ok(p.has("outside/keep.txt"))
  assert.ok(p.has("outside/release/keep.txt"))
})

test("a folder with files in Git is kept", (t) => {
  const p = project(t)
  p.write("project/apps/api/dist/main.js")
  execFileSync("git", ["add", "apps/api/dist/main.js"], { cwd: p.root })
  assert.equal(p.clean(), false)
  assert.ok(p.has("project/apps/api/dist/main.js"))
})

test("nothing is removed while the dev server runs", (t) => {
  const p = project(t)
  p.write("project/.turbo/cache/a.tar.zst")
  p.write("project/apps/web/.next/dev/lock")
  const lock = join(p.root, "apps/web/.next/dev/lock")
  writeFileSync(lock, JSON.stringify({ pid: process.pid, port: 3000 }))
  assert.equal(p.clean(), false)
  assert.ok(p.has("project/.turbo/cache/a.tar.zst"))
})

test("a hard linked file is counted once and not as recoverable", (t) => {
  const p = project(t)
  p.write("project/node_modules/a.js", 1000)
  linkSync(join(p.root, "node_modules/a.js"), join(p.root, "node_modules/b.js"))
  const { rows } = report(p.root)
  const row = rows.find((row) => row.path === "node_modules")
  assert.deepEqual([row.size, row.own, row.files], [1000, 0, 1])
})

test("the list never names source, settings or data", () => {
  for (const path of GENERATED) {
    assert.match(path, /(\.turbo|\.next|dist|generated|release|\.tsbuildinfo)$/)
    assert.doesNotMatch(path, /\.\.|^\/|:|\.env|prisma|\.git/)
  }
})
