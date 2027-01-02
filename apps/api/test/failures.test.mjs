// What a caller sees when the server or its database fails.
import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { createServer, connect } from "node:net"
import { test } from "node:test"
import { apiErrorSchema } from "@trueteams/api-contracts"
import { createApp } from "../dist/app.js"
import { loadConfig } from "../dist/config.js"
import { WORK_REPOSITORY } from "../dist/work/repository.js"

const APP = "http://localhost:3000"
const database = process.env.TEST_DATABASE_URL
const run = Date.now().toString(36)

async function start(url) {
  const app = await createApp(
    loadConfig({
      AUTH_SECRET: "test-only-secret-".repeat(3),
      ...(url ? { DATABASE_URL: url } : {}),
    }),
    { mailer: { send() {} } }
  )
  await app.listen(0, "127.0.0.1")
  const base = "http://127.0.0.1:" + app.getHttpServer().address().port
  let cookie = ""
  const call = async (method, path, body) => {
    const res = await fetch(base + path, {
      method,
      headers: {
        origin: APP,
        cookie,
        ...(body && { "content-type": "application/json" }),
      },
      body: body && JSON.stringify(body),
    })
    const text = await res.text()
    return { res, status: res.status, text }
  }
  const signUp = await call("POST", "/api/auth/sign-up/email", {
    name: "Owner",
    email: "failures." + run + Math.random() + "@example.com",
    password: "correct-horse-battery",
  })
  cookie = signUp.res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ")
  const org = await call("POST", "/api/auth/organization/create", {
    name: "Failures",
    slug: "failures-" + run + Math.random().toString(36).slice(2),
  })
  return { app, call, ws: "/api/v1/workspaces/" + JSON.parse(org.text).id }
}

test("an answer that breaks its contract is not sent", async (t) => {
  const { app, call, ws } = await start(database)
  t.after(() => app.close())
  // Stands for a bug or an unexpected row: the store returns a wrong project.
  const store = app.get(WORK_REPOSITORY)
  const project = (extra) => ({
    id: randomUUID(),
    workspaceId: ws.split("/").at(-1),
    name: "Site",
    description: "",
    accent: "info",
    image: null,
    memberIds: [],
    lists: [],
    listOwners: {},
    archived: false,
    createdAt: new Date().toISOString(),
    ...extra,
  })
  const logged = []
  const write = process.stdout.write
  t.mock.method(process.stdout, "write", function (line, ...rest) {
    logged.push(String(line))
    return write.call(this, line, ...rest)
  })
  const list = t.mock.method(store, "listProjects", async () => [
    project({ name: ["secret-value"] }),
  ])
  const broken = await call("GET", ws + "/projects")
  assert.equal(broken.status, 500)
  const error = apiErrorSchema.strict().parse(JSON.parse(broken.text))
  assert.equal(error.message, "Something went wrong.")
  const line = logged.find((entry) => entry.includes("unhandled error"))
  assert.match(line, /expected string, received array/)
  assert.doesNotMatch(line, /secret-value/)

  // Extra fields are dropped, whatever the code behind the route returns.
  list.mock.mockImplementation(async () => [
    project({ passwordHash: "secret-value" }),
  ])
  for (const path of ["/projects", "/snapshot"]) {
    const extra = await call("GET", ws + path)
    assert.equal(extra.status, 200, extra.text)
    assert.match(extra.text, /"Site"/)
    assert.doesNotMatch(extra.text, /secret-value/)
  }
})

test(
  "a lost database is 503, and heals",
  { skip: !database && "needs TEST_DATABASE_URL" },
  async (t) => {
    // PostgreSQL behind a small proxy that can be cut.
    const target = new URL(database)
    const open = new Set()
    let up = true
    const proxy = createServer((client) => {
      if (!up) return client.destroy()
      const server = connect(Number(target.port || 5432), target.hostname)
      for (const [from, to] of [
        [client, server],
        [server, client],
      ]) {
        open.add(from)
        from.pipe(to)
        from.on("error", () => to.destroy())
        from.on("close", () => {
          open.delete(from)
          to.destroy()
        })
      }
    })
    await new Promise((done) => proxy.listen(0, "127.0.0.1", done))
    const url = new URL(database)
    url.hostname = "127.0.0.1"
    url.port = String(proxy.address().port)
    const { app, call, ws } = await start(url.href)
    t.after(async () => {
      await app.close()
      for (const socket of open) socket.destroy()
      proxy.close()
    })
    assert.equal((await call("GET", ws + "/projects")).status, 200)
    up = false
    for (const socket of open) socket.destroy()
    for (const [method, path, body] of [
      ["GET", "/projects"],
      ["GET", "/snapshot"],
      ["POST", "/projects", { name: "Lost" }],
    ]) {
      const lost = await call(method, ws + path, body)
      // Never "not found" or "signed out": nobody knows that now.
      assert.equal(lost.status, 503, path + " " + lost.text)
      const error = apiErrorSchema.strict().parse(JSON.parse(lost.text))
      assert.equal(error.code, "unavailable")
      assert.doesNotMatch(lost.text, /prisma|127\.0\.0\.1|ECONN/i)
    }
    up = true
    assert.equal((await call("GET", ws + "/projects")).status, 200)
  }
)
