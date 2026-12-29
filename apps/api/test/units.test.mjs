import assert from "node:assert/strict"
import { test } from "node:test"
import { safePath } from "../dist/common/http.js"
import { pageOf } from "../dist/common/paging.js"
import { fileType, readUpload } from "../dist/common/uploads.js"
import { loadConfig } from "../dist/config.js"
import { createJobQueue } from "../dist/jobs/queue.js"

test("a failing job is retried until it succeeds", async () => {
  const jobs = createJobQueue({ retryDelays: [5, 5] })
  let attempts = 0
  jobs.add("flaky", async () => {
    if (++attempts < 3) throw new Error("not yet")
  })
  await jobs.drain(1000)
  assert.equal(attempts, 3)
})

test("a job stops after its last retry", async () => {
  const jobs = createJobQueue({ retryDelays: [5] })
  let attempts = 0
  jobs.add("broken", async () => {
    attempts++
    throw new Error("always")
  })
  await jobs.drain(1000)
  assert.equal(attempts, 2)
})

test("draining gives up after the timeout", async () => {
  const jobs = createJobQueue()
  jobs.add("stuck", () => new Promise(() => {}))
  await jobs.drain(20)
})

test("reset tokens never reach the log", () => {
  assert.equal(
    safePath("/api/auth/reset-password/secret-token?callbackURL=x"),
    "/api/auth/reset-password/[redacted]"
  )
  assert.equal(safePath("/api/v1/tasks?q=1"), "/api/v1/tasks")
})

test("production refuses to start without a secret and mail settings", () => {
  assert.throws(() => loadConfig({ NODE_ENV: "production" }), /required/)
})

test("lists are cut into pages", () => {
  const all = [1, 2, 3, 4, 5]
  const page = (page) => pageOf(all, { page, pageSize: 2 })
  assert.deepEqual(page(1), { items: [1, 2], page: 1, pageSize: 2, total: 5 })
  assert.deepEqual(page(3).items, [5])
  assert.deepEqual(page(4), { items: [], page: 4, pageSize: 2, total: 5 })
})

test("uploads are measured and recognised by their bytes", () => {
  const base64 = (bytes) => Buffer.from(bytes).toString("base64")
  const png = readUpload(base64([0x89, 0x50, 0x4e, 0x47, 1]))
  assert.equal(fileType(png), "image/png")
  // A page named as a picture stays a plain download.
  assert.equal(
    fileType(Buffer.from("<html>hello</html>")),
    "application/octet-stream"
  )
  assert.throws(() => readUpload(""), /up to 2 MB/)
  assert.throws(
    () => readUpload(Buffer.alloc(2 * 1024 * 1024 + 1).toString("base64")),
    /up to 2 MB/
  )
})
