// Every route under /api/v1 against its published contract: the documented
// success, each way in that must be refused, and docs/api/endpoints.md.
import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { readFileSync } from "node:fs"
import { after, before, test } from "node:test"
import "reflect-metadata"
import { RequestMethod } from "@nestjs/common"
import * as contracts from "@trueteams/api-contracts"
import { createApp } from "../dist/app.js"
import { loadConfig } from "../dist/config.js"
import {
  FeaturesController,
  HealthController,
} from "../dist/health.controller.js"
import { RecordsController } from "../dist/records/records.controller.js"
import { SnapshotController } from "../dist/snapshot.controller.js"
import { BackgroundsController } from "../dist/work/backgrounds.controller.js"
import { CollaborationController } from "../dist/work/collaboration.controller.js"
import { WorkController } from "../dist/work/work.controller.js"

const APP = "http://localhost:3000"
const database = process.env.TEST_DATABASE_URL
const run = Date.now().toString(36)
const WS = "/api/v1/workspaces/:workspaceId"
const PNG = Buffer.from("\x89PNG\r\n\x1a\n-not-really-", "latin1")
const WEBP = Buffer.from("RIFF\0\0\0\0WEBP-not-really-", "latin1")

const schemaNames = new Map(
  Object.entries(contracts).map(([name, value]) => [value, name])
)
const routes = [
  HealthController,
  FeaturesController,
  WorkController,
  CollaborationController,
  RecordsController,
  SnapshotController,
  BackgroundsController,
].flatMap((controller) => {
  const root = Reflect.getMetadata("path", controller)
  return Object.getOwnPropertyNames(controller.prototype).flatMap((name) => {
    const handler = controller.prototype[name]
    const verb = Reflect.getMetadata("method", handler)
    if (verb === undefined) return []
    const path = Reflect.getMetadata("path", handler)
    const method = RequestMethod[verb]
    const { schema } =
      Reflect.getMetadata("class_serializer:options", handler) ?? {}
    return {
      key: method + " /" + root + (path === "/" ? "" : "/" + path),
      method,
      path: "/" + root + (path === "/" ? "" : "/" + path),
      access: Reflect.getMetadata("trueteams:permission", handler) ?? "public",
      status:
        Reflect.getMetadata("__httpCode__", handler) ??
        (method === "POST" ? 201 : 200),
      schema,
    }
  })
})
const scoped = routes.filter((route) => route.path.startsWith(WS + "/"))
const files = new Map([
  ["GET " + WS + "/messages/:id/attachment", ["image/png", PNG]],
  ["GET " + WS + "/tasks/:taskId/attachments/:id", ["image/png", PNG]],
  ["GET " + WS + "/backgrounds/:id", ["image/webp", WEBP]],
])

let app
let base
let requests = 0
const people = {}
let ws

before(async () => {
  app = await createApp(
    loadConfig({
      AUTH_SECRET: "test-only-secret-".repeat(3),
      // Each request comes from its own address, so no rate limit is met.
      API_TRUST_PROXY: "1",
      ...(database ? { DATABASE_URL: database } : {}),
    }),
    { mailer: { send() {} } }
  )
  await app.listen(0, "127.0.0.1")
  base = "http://127.0.0.1:" + app.getHttpServer().address().port
  for (const name of ["owner", "member", "outsider"]) {
    const email = name + ".contract." + run + "@example.com"
    const made = await call(null, "POST", "/api/auth/sign-up/email", {
      name,
      email,
      password: "correct-horse-battery",
    })
    assert.equal(made.status, 200, JSON.stringify(made.data))
    people[name] = {
      email,
      id: made.data.user.id,
      cookie: made.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; "),
    }
  }
  const { data } = await call(
    people.owner,
    "POST",
    "/api/auth/organization/create",
    { name: "Contracts", slug: "contracts-" + run }
  )
  const invited = await call(
    people.owner,
    "POST",
    "/api/auth/organization/invite-member",
    { email: people.member.email, role: "member", organizationId: data.id }
  )
  await call(
    people.member,
    "POST",
    "/api/auth/organization/accept-invitation",
    { invitationId: invited.data.id }
  )
  ws = "/api/v1/workspaces/" + data.id
})
after(() => app?.close())

async function call(who, method, path, body, headers = {}) {
  requests += 1
  const res = await fetch(base + path, {
    method,
    redirect: "manual",
    headers: {
      origin: APP,
      "x-forwarded-for":
        "10.0." + (requests >> 8) + "." + ((requests & 255) + 1),
      ...(body !== undefined && { "content-type": "application/json" }),
      ...(who && { cookie: who.cookie }),
      ...headers,
    },
    body:
      body === undefined || typeof body === "string"
        ? body
        : JSON.stringify(body),
  })
  const bytes = Buffer.from(await res.arrayBuffer())
  const type = res.headers.get("content-type") ?? ""
  return {
    status: res.status,
    headers: res.headers,
    type,
    bytes,
    data: type.startsWith("application/json")
      ? JSON.parse(bytes.toString())
      : undefined,
  }
}
/** The one error shape, with nothing from inside the server in it. */
function refused(res, status, code, label) {
  assert.equal(res.status, status, label + " " + res.bytes)
  assert.match(res.type, /^application\/json/, label)
  const error = contracts.apiErrorSchema.strict().parse(res.data)
  assert.equal(error.code, code, label)
  assert.equal(error.requestId, res.headers.get("x-request-id"), label)
  assert.doesNotMatch(error.message, /prisma|postgres|select |at .*\.js/i)
}
/** A real address for a route, with ids that belong to nothing. */
const fill = (path, id = randomUUID()) =>
  path
    .replace(WS, ws)
    .replace(/:\w+/g, () => id)
    .replace(/(\/performance\/[^/]+)$/, "$1?today=2027-01-10&offset=0")

test("every route declares what it answers", () => {
  assert.equal(new Set(routes.map((r) => r.key)).size, routes.length)
  for (const { key, schema, status } of routes)
    if (files.has(key)) assert.equal(schema, undefined, key)
    else if (status === 204) assert.equal(schema, undefined, key)
    else assert.ok(schemaNames.get(schema), key + " has no shared schema")
})

test("docs/api/endpoints.md lists exactly these routes", () => {
  const text = readFileSync(
    new URL("../../../docs/api/endpoints.md", import.meta.url),
    "utf8"
  )
  const documented = text
    .split(/\r?\n/)
    .map((line) => line.split("|").map((cell) => cell.trim()))
    .filter((cells) => /^`(GET|POST|PATCH|PUT|DELETE)`$/.test(cells[1]))
    .map(([, method, path, access, , answer]) =>
      [method, path, access, answer].join(" ").replaceAll("`", "")
    )
    .filter((row) => !row.includes("/api/auth/"))
  const actual = routes.map(({ method, path, access, status, schema, key }) => {
    const list = ["array"].includes(answers.get(key)) ? "[]" : ""
    const what = files.has(key)
      ? " file"
      : schema
        ? " " + schemaNames.get(schema) + list
        : ""
    return [method, path.replace(WS, "…"), access, status + what].join(" ")
  })
  assert.deepEqual(documented.sort(), actual.sort())
})

/** Whether a route answers with a list, filled in by the next table. */
const answers = new Map(
  [
    "GET " + WS + "/projects",
    "POST " + WS + "/tasks/bulk",
    "GET " + WS + "/messages",
    "GET " + WS + "/messages/recent",
    "GET " + WS + "/tasks/:taskId/comments",
    "GET " + WS + "/tasks/:taskId/subtasks",
    "GET " + WS + "/backgrounds",
  ].map((key) => [key, "array"])
)

test("every route gives its documented success", async () => {
  const { owner, member } = people
  const left = new Set(routes.map((r) => r.key))
  /** Calls a route and checks status, type and body against its contract. */
  async function ok(who, method, route, ids = [], body, query = "") {
    const path = route.startsWith("/") ? route : WS + "/" + route
    const found = routes.find((r) => r.key === method + " " + path)
    assert.ok(found, method + " " + path)
    let next = 0
    const url = path.replace(WS, ws).replace(/:\w+/g, () => ids[next++])
    const res = await call(who, method, url + query, body)
    const label = found.key + " " + res.bytes.toString("utf8", 0, 300)
    assert.equal(res.status, found.status, label)
    left.delete(found.key)
    const file = files.get(found.key)
    if (file) {
      assert.equal(res.type, file[0], label)
      assert.match(res.headers.get("content-disposition"), /^attachment;/)
      assert.deepEqual(res.bytes, file[1])
      return
    }
    if (found.status === 204) {
      assert.equal(res.bytes.length, 0, label)
      return
    }
    assert.match(res.type, /^application\/json/, label)
    const list = answers.get(found.key) === "array"
    assert.equal(Array.isArray(res.data), list, label)
    const schema = list ? found.schema.array() : found.schema
    assert.deepEqual(schema.parse(res.data), res.data, label)
    return res.data
  }
  await ok(null, "GET", "/health")
  await ok(null, "GET", "/api/v1/features")

  const input = { name: "Site", memberIds: [member.id] }
  const project = await ok(owner, "POST", "projects", [], input)
  const id = project.id
  await ok(owner, "POST", "projects/:id/lists", [id], { name: "Ideas" })
  await ok(owner, "PATCH", "projects/:id/lists", [id], {
    name: "Ideas",
    newName: "Plans",
  })
  const listed = await ok(owner, "POST", "projects/:id/lists/delete", [id], {
    name: "Plans",
  })
  assert.deepEqual(listed.lists, [])
  await ok(owner, "PATCH", "projects/:id", [id], { description: "Main" })
  await ok(member, "GET", "projects")

  const fields = { title: "Header", projectId: id, assigneeId: owner.id }
  const task = await ok(member, "POST", "tasks", [], {
    ...fields,
    due: "2027-01-10",
  })
  await ok(member, "GET", "tasks/:id", [task.id])
  const edited = await ok(member, "PATCH", "tasks/:id", [task.id], {
    version: task.version,
    priority: "High",
  })
  assert.equal(edited.version, task.version + 1)
  await ok(member, "POST", "tasks/:id/move", [task.id], { stage: "Done" })
  await ok(member, "POST", "tasks/bulk", [], { ids: [task.id], stage: "To do" })
  const page = await ok(member, "GET", "tasks", [], undefined, "?pageSize=1")
  assert.deepEqual([page.total, page.items.length], [1, 1])

  await ok(member, "POST", "tasks/:taskId/comments", [task.id], { text: "Hi" })
  await ok(member, "GET", "tasks/:taskId/comments", [task.id])
  const subtask = await ok(
    member,
    "POST",
    "tasks/:taskId/subtasks",
    [task.id],
    {
      title: "Logo",
    }
  )
  await ok(member, "GET", "tasks/:taskId/subtasks", [task.id])
  const sub = [task.id, subtask.id]
  await ok(member, "PATCH", "tasks/:taskId/subtasks/:id", sub, { done: true })
  await ok(member, "DELETE", "tasks/:taskId/subtasks/:id", sub)
  const file = { name: "logo.png", data: PNG.toString("base64") }
  const saved = await ok(
    member,
    "POST",
    "tasks/:taskId/attachments",
    [task.id],
    file
  )
  assert.equal(saved.type, "image/png")
  const kept = [task.id, saved.id]
  await ok(member, "GET", "tasks/:taskId/attachments/:id", kept)

  const message = await ok(member, "POST", "messages", [], {
    text: "Logo",
    attachment: file,
  })
  await ok(member, "GET", "messages")
  await ok(member, "GET", "messages/recent")
  await ok(member, "GET", "messages/:id/attachment", [message.id])
  await ok(member, "PATCH", "messages/:id", [message.id], { text: "New logo" })
  await ok(member, "DELETE", "messages/:id", [message.id])
  const status = await ok(member, "POST", "messages/status", [], { chat: {} })
  assert.equal(status.presence[member.id].online, true)

  const picture = { data: WEBP.toString("base64") }
  const background = await ok(member, "POST", "backgrounds", [], picture)
  assert.equal(background.type, "image/webp")
  assert.deepEqual(await ok(member, "GET", "backgrounds"), [background])
  await ok(member, "GET", "backgrounds/:id", [background.id])
  await ok(member, "DELETE", "backgrounds/:id", [background.id])

  const news = await ok(owner, "GET", "notifications")
  await ok(owner, "PATCH", "notifications/:id", [news.items[0].id], {
    read: true,
  })
  await ok(owner, "POST", "notifications/read-all")

  const doc = await ok(member, "POST", "documents", [], { title: "Brief" })
  await ok(member, "PATCH", "documents/:id", [doc.id], {
    version: 1,
    body: "Goals",
  })
  await ok(member, "GET", "documents")
  const entry = await ok(member, "POST", "time-entries", [], {
    taskId: task.id,
    day: "2027-01-09",
    minutes: 30,
  })
  await ok(member, "PATCH", "time-entries/:id", [entry.id], { minutes: 45 })
  await ok(member, "GET", "time-entries")
  assert.deepEqual(await ok(member, "GET", "timer"), { timer: null })
  await ok(member, "POST", "timer", [], { taskId: task.id })
  const running = await ok(member, "GET", "timer")
  assert.equal(running.timer.taskId, task.id)
  await ok(member, "POST", "timer/stop", [], {})
  await ok(member, "POST", "timer", [], { taskId: task.id })
  await ok(member, "DELETE", "timer")
  const issue = await ok(member, "POST", "issues", [], {
    title: "Broken",
    assigneeId: owner.id,
    taskId: task.id,
  })
  await ok(member, "PATCH", "issues/:id", [issue.id], {
    version: 1,
    status: "Resolved",
  })
  await ok(member, "GET", "issues")
  const check = await ok(member, "POST", "test-cases", [], { title: "Login" })
  await ok(member, "PATCH", "test-cases/:id", [check.id], { result: "Passed" })
  await ok(member, "GET", "test-cases")
  await ok(member, "GET", "reports/summary")
  await ok(
    owner,
    "GET",
    "performance/:userId",
    [owner.id],
    undefined,
    "?today=2027-01-10&offset=0"
  )
  const snapshot = await ok(owner, "GET", "snapshot")
  assert.deepEqual(
    [snapshot.tasks.length, snapshot.attachments.length, snapshot.time.length],
    [1, 1, 2]
  )

  await ok(member, "DELETE", "documents/:id", [doc.id])
  await ok(member, "DELETE", "time-entries/:id", [entry.id])
  await ok(member, "DELETE", "issues/:id", [issue.id])
  await ok(member, "DELETE", "test-cases/:id", [check.id])
  await ok(member, "DELETE", "tasks/:taskId/attachments/:id", kept)
  await ok(owner, "DELETE", "tasks/:id", [task.id])
  await ok(owner, "DELETE", "projects/:id", [id])
  assert.deepEqual([...left], [])
})

test("backgrounds are private, and three at most", async () => {
  const { owner, member } = people
  const url = ws + "/backgrounds"
  const body = { data: WEBP.toString("base64") }
  // All at once, so a race cannot slip a fourth one in.
  const made = await Promise.all(
    [1, 2, 3, 4, 5].map(() => call(member, "POST", url, body))
  )
  assert.deepEqual(made.map((r) => r.status).sort(), [201, 201, 201, 400, 400])
  const kept = (await call(member, "GET", url)).data
  assert.equal(kept.length, 3)
  assert.deepEqual((await call(owner, "GET", url)).data, [])
  const one = url + "/" + kept[0].id
  refused(await call(owner, "GET", one), 404, "not_found", "another person")
  refused(await call(owner, "DELETE", one), 404, "not_found", "another person")
  const file = await call(member, "GET", one)
  assert.match(file.headers.get("cache-control"), /^private/)
  // Larger than other bodies may be, up to its own limit.
  await call(member, "DELETE", one)
  const padded = (size) => ({
    data: Buffer.concat([WEBP, Buffer.alloc(size - WEBP.length)]).toString(
      "base64"
    ),
  })
  const most = contracts.BACKGROUND_BYTES
  refused(
    await call(member, "POST", url, padded(most + 1)),
    400,
    "invalid_request",
    "too large"
  )
  assert.equal((await call(member, "POST", url, padded(most))).status, 201)
  for (const { id } of (await call(member, "GET", url)).data)
    assert.equal((await call(member, "DELETE", url + "/" + id)).status, 204)
})

test("nobody gets in without a session, membership and permission", async () => {
  const { owner, member, outsider } = people
  await Promise.all(
    scoped.map(async ({ key, method, path, access }) => {
      const url = fill(path)
      const body = ["POST", "PATCH"].includes(method) ? {} : undefined
      const as = (who, headers) => call(who, method, url, body, headers)
      refused(await as(null), 401, "unauthenticated", key)
      const hidden = await as(outsider)
      refused(hidden, 404, "not_found", key)
      // The same words for a workspace that does not exist.
      const nowhere = url.replace(ws, "/api/v1/workspaces/" + randomUUID())
      const missing = await call(owner, method, nowhere, body)
      refused(missing, 404, "not_found", key)
      assert.equal(missing.data.message, hidden.data.message)
      if (method !== "GET")
        refused(
          await as(owner, { origin: "https://evil.example" }),
          403,
          "forbidden",
          key
        )
      if (access === "manage") refused(await as(member), 403, "forbidden", key)
    })
  )
})

/** A body with nothing wrong in it, so only the address can be refused. */
const bodies = {
  "PATCH tasks": { version: 1 },
  "PATCH documents": { version: 1 },
  "PATCH issues": { version: 1 },
  "PATCH notifications": { read: true },
  "PATCH messages": { text: "A" },
  "POST move": { stage: "Done" },
  "POST lists": { name: "A" },
  "PATCH lists": { name: "A", newName: "B" },
  "POST delete": { name: "A" },
  "POST comments": { text: "A" },
  "POST subtasks": { title: "A" },
  "POST attachments": { name: "a", data: "aGk=" },
  "POST backgrounds": { data: "aGk=" },
}
function validBody(method, path) {
  const names = path.split("/").filter((part) => !part.startsWith(":"))
  return (
    bodies[method + " " + names.at(-1)] ??
    (["POST", "PATCH"].includes(method) ? {} : undefined)
  )
}

test("a malformed id is refused before it reaches the database", async () => {
  const { owner } = people
  let checked = 0
  async function check({ key, method, path }) {
    const body = validBody(method, path)
    const elsewhere = fill(path).replace(ws, "/api/v1/workspaces/nope")
    refused(
      await call(owner, method, elsewhere, body),
      400,
      "invalid_request",
      key
    )
    if (!path.slice(WS.length).includes(":")) return
    for (const id of ["nope", "123", "%00", "' OR 1=1", randomUUID() + "0"]) {
      const url = fill(path, encodeURIComponent(decodeURIComponent(id)))
      const res = await call(owner, method, url, body)
      refused(res, 400, "invalid_request", key + " " + id)
      assert.match(res.data.message, /Not a valid id/)
      checked += 1
    }
  }
  await Promise.all(scoped.map(check))
  assert.ok(checked > 50)
})

test("an id that belongs to nothing is a 404", async () => {
  for (const { key, method, path } of scoped) {
    if (!path.slice(WS.length).includes(":")) continue
    const body = validBody(method, path)
    const res = await call(people.owner, method, fill(path), body)
    refused(res, 404, "not_found", key)
  }
})

test("bodies and queries are checked field by field", async () => {
  const { owner } = people
  const project = (
    await call(owner, "POST", ws + "/projects", { name: "Inputs" })
  ).data
  const task = { title: "T", projectId: project.id, assigneeId: owner.id }
  const due = "2027-01-10"
  const made = (await call(owner, "POST", ws + "/tasks", { ...task, due })).data
  const time = { taskId: made.id, day: due, minutes: 5 }
  const long = "x".repeat(50_000)
  const bad = [
    ["POST", "projects", {}],
    ["POST", "projects", { name: "  " }],
    ["POST", "projects", { name: "x".repeat(61) }],
    ["POST", "projects", { name: "A", accent: "pink" }],
    ["POST", "projects", { name: "A", image: "https://example.com/a.png" }],
    ["POST", "projects", { name: "A", image: "data:image/svg+xml;base64,AA" }],
    [
      "POST",
      "projects",
      { name: "A", image: "data:image/png;base64," + "A".repeat(60_000) },
    ],
    ["POST", "projects", { name: "A", extra: 1 }],
    ["POST", "projects", { name: "A", memberIds: ["nope"] }],
    ["POST", "projects", { name: "nul\0" }],
    ["POST", "projects", "{bad"],
    ["POST", "projects", "[]"],
    ["POST", "projects", "null"],
    ["POST", "tasks", task],
    ["POST", "tasks", { ...task, due: "2027-02-30" }],
    ["POST", "tasks", { ...task, due: "0000-01-01" }],
    ["POST", "tasks", { ...task, due, start: "2027-01-11" }],
    ["POST", "tasks", { ...task, due, priority: "Urgent" }],
    ["POST", "tasks", { ...task, due, stage: "Nowhere" }],
    ["POST", "tasks", { ...task, due, assigneeId: people.outsider.id }],
    ["POST", "tasks", { ...task, due, labels: Array(21).fill("a") }],
    ["PATCH", "tasks/" + made.id, { title: "No version" }],
    ["PATCH", "tasks/" + made.id, { version: 0 }],
    ["PATCH", "tasks/" + made.id, { version: 1.5 }],
    ["POST", "tasks/bulk", { ids: [] }],
    ["POST", "tasks/bulk", { ids: ["nope"] }],
    ["POST", "tasks/" + made.id + "/move", { stage: "" }],
    ["POST", "tasks/" + made.id + "/comments", { text: long }],
    ["POST", "tasks/" + made.id + "/attachments", { name: "a", data: "!" }],
    ["POST", "tasks/" + made.id + "/attachments", { name: "", data: "aGk=" }],
    ["POST", "backgrounds", {}],
    ["POST", "backgrounds", { data: "!" }],
    // Text and PNG: the app converts pictures before it sends them.
    ["POST", "backgrounds", { data: "aGk=" }],
    ["POST", "backgrounds", { data: PNG.toString("base64") }],
    ["POST", "messages", {}],
    ["POST", "messages", { text: "a", to: "nope" }],
    ["POST", "messages", { text: "a", to: owner.id }],
    ["POST", "messages/status", { chat: {}, readAt: "yesterday" }],
    ["POST", "messages/status", { chat: {}, readAt: "0000-01-01T00:00:00Z" }],
    ["POST", "documents", { title: "A", body: long }],
    ["POST", "documents", { title: "A", body: "a\0b" }],
    ["POST", "time-entries", { ...time, minutes: 0 }],
    ["POST", "time-entries", { ...time, minutes: 1441 }],
    ["POST", "time-entries", { ...time, day: "10/01/2027" }],
    ["POST", "issues", { title: "A", assigneeId: owner.id, severity: "Bad" }],
    ["POST", "test-cases", { title: "A", projectId: "nope" }],
    ["GET", "tasks?page=0"],
    ["GET", "tasks?page=1.5"],
    ["GET", "tasks?page=abc"],
    ["GET", "tasks?page=99999999999"],
    ["GET", "tasks?pageSize=0"],
    ["GET", "tasks?pageSize=101"],
    ["GET", "tasks?page=1&page=2"],
    ["GET", "tasks?sort=title"],
    ["GET", "tasks?projectId=nope"],
    ["GET", "tasks?priority=Urgent"],
    ["GET", "notifications?pageSize=-1"],
    ["GET", "documents?projectId=nope"],
    ["GET", "time-entries?from=2027-13-01"],
    ["GET", "issues?severity=Bad"],
    ["GET", "test-cases?page=0"],
    ["GET", "messages?with=nope"],
    ["GET", "messages?with=" + owner.id + "&project=" + project.id],
    ["GET", "reports/summary?today=soon"],
    ["GET", "performance/" + owner.id],
    ["GET", "performance/" + owner.id + "?today=2027-01-10&offset=900"],
  ]
  for (const [method, path, body] of bad)
    refused(
      await call(owner, method, ws + "/" + path, body),
      400,
      "invalid_request",
      method + " " + path + " " + JSON.stringify(body)?.slice(0, 80)
    )
})

test("conflicts, sizes, types and unknown addresses", async () => {
  const { owner } = people
  const post = (path, body, headers) =>
    call(owner, "POST", ws + "/" + path, body, headers)
  const { data: doc } = await post("documents", { title: "Shared" })
  const edit = (title) =>
    call(owner, "PATCH", ws + "/documents/" + doc.id, { version: 1, title })
  assert.equal((await edit("First")).status, 200)
  refused(await edit("Second"), 409, "conflict", "stale version")
  const { data } = await call(owner, "GET", ws + "/documents")
  assert.equal(data.items.find((d) => d.id === doc.id).title, "First")

  const big = { name: "x".repeat(300_000) }
  refused(await post("projects", big), 413, "too_large", "body")
  refused(
    await post("messages", { text: "x".repeat(3_200_000) }),
    413,
    "too_large",
    "message"
  )
  refused(
    await post("projects", "{}", { "content-encoding": "nope" }),
    415,
    "unsupported_media_type",
    "encoding"
  )
  for (const [method, path] of [
    ["GET", "/api/v1/nope"],
    ["GET", "/nope"],
    ["DELETE", ws + "/projects"],
    ["GET", ws + "/%zz"],
  ])
    refused(await call(owner, method, path), 404, "not_found", path)
  // Better Auth reads its own bodies; the limits in front of it are ours.
  refused(
    await call(null, "POST", "/api/auth/sign-in/email", {
      email: "x".repeat(40_000),
    }),
    413,
    "too_large",
    "auth body"
  )
})

test("too many requests are told when to come back", async () => {
  let last
  for (let sent = 0; sent <= 300; sent += 50)
    last = await Promise.all(
      Array.from({ length: 50 }, () =>
        call(null, "GET", ws + "/projects", undefined, {
          "x-forwarded-for": "203.0.113.9",
        })
      )
    )
  const limited = last.at(-1)
  refused(limited, 429, "rate_limited", "limit")
  const wait = Number(limited.headers.get("retry-after"))
  assert.ok(wait >= 1 && wait <= 60, "retry-after " + wait)
})

test("Better Auth answers as the shared auth contracts say", async () => {
  const { owner, outsider } = people
  const auth = async (who, method, path, body, schema) => {
    const res = await call(who, method, "/api/auth/" + path, body)
    assert.equal(res.status, 200, path + " " + res.bytes)
    return schema.parse(res.data)
  }
  const c = contracts
  const post = (who, path, body, schema) =>
    auth(who, "POST", path, body, schema)
  const session = await auth(
    owner,
    "GET",
    "get-session",
    undefined,
    c.sessionSchema
  )
  // The cookie is the session; its token is never handed to the app.
  assert.deepEqual(Object.keys(session), ["user"])
  assert.equal(
    await auth(null, "GET", "get-session", undefined, c.sessionSchema),
    null
  )
  const name = "Contract " + run
  const org = await post(
    owner,
    "organization/create",
    { name, slug: "auth-" + run },
    c.organizationSchema
  )
  const organizationId = org.id
  await post(
    owner,
    "organization/update",
    { organizationId, data: { name } },
    c.organizationSchema
  )
  await post(
    owner,
    "organization/set-active",
    { organizationId },
    c.organizationSchema
  )
  const list = await auth(
    owner,
    "GET",
    "organization/list",
    undefined,
    c.organizationListSchema
  )
  assert.ok(list.some((o) => o.id === organizationId))
  const invite = () =>
    post(
      owner,
      "organization/invite-member",
      { email: outsider.email, role: "member", organizationId },
      c.invitationSchema
    )
  const statusOf = (id) =>
    auth(
      outsider,
      "GET",
      "invitation-status?id=" + id,
      undefined,
      c.invitationStatusSchema
    )
  const first = await invite()
  await auth(
    owner,
    "GET",
    "organization/list-invitations?organizationId=" + organizationId,
    undefined,
    c.invitationListSchema
  )
  await post(
    owner,
    "organization/cancel-invitation",
    { invitationId: first.id },
    c.invitationSchema
  )
  assert.equal((await statusOf(first.id)).status, "canceled")
  assert.equal((await statusOf("nope")).status, "invalid")
  const second = await invite()
  await auth(
    outsider,
    "GET",
    "organization/get-invitation?id=" + second.id,
    undefined,
    c.invitationDetailsSchema
  )
  await post(
    outsider,
    "organization/reject-invitation",
    { invitationId: second.id },
    c.invitationAnswerSchema
  )
  const third = await invite()
  await post(
    outsider,
    "organization/accept-invitation",
    { invitationId: third.id },
    c.invitationAnswerSchema
  )
  assert.deepEqual(await statusOf(third.id), {
    status: "accepted",
    member: true,
    organizationId,
  })
  await post(
    owner,
    "organization/delete",
    { organizationId },
    c.organizationSchema
  )
  await post(owner, "update-user", { name: "Owner" }, c.authStatusSchema)
  const email = "auth." + run + "@example.com"
  const password = "correct-horse-battery"
  assert.deepEqual(
    await post(
      null,
      "sign-up/email",
      { name: "New", email, password },
      c.signUpSchema
    ),
    { signedIn: true }
  )
  await post(null, "sign-in/email", { email, password }, c.signInSchema)
  await post(
    null,
    "request-password-reset",
    { email, redirectTo: APP + "/reset-password" },
    c.authStatusSchema
  )
  await post(null, "send-verification-email", { email }, c.authStatusSchema)
  await post(
    outsider,
    "change-password",
    { currentPassword: password, newPassword: password + "1" },
    c.passwordChangedSchema
  )
  for (const [path, body] of [
    ["update-user", { name: "nul\0" }],
    ["organization/create", { name: "nul\0", slug: "nul-" + run }],
    ["organization/set-active", { organizationId: "nope" }],
  ]) {
    const res = await call(owner, "POST", "/api/auth/" + path, body)
    assert.equal(res.status, 400, path)
    c.errorBodySchema.parse(res.data)
  }
  await post(outsider, "sign-out", {}, c.signOutSchema)
})
