import assert from "node:assert/strict"
import { createServer, type RequestListener } from "node:http"
import type { AddressInfo } from "node:net"
import { after, before, beforeEach, test } from "node:test"
import {
  apiErrorSchema,
  featuresResponseSchema,
  sessionSchema,
} from "@trueteams/api-contracts"

let handle: RequestListener = (_, response) => response.end()
let received: { method: string; accept: string; body: string }[] = []
const server = createServer((request, response) => {
  let body = ""
  request.on("data", (part) => (body += part))
  request.on("end", () => {
    received.push({
      method: request.method!,
      accept: request.headers.accept!,
      body,
    })
    handle(request, response)
  })
})
let api: typeof import("../features/api/client")

before(async () => {
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done))
  process.env.NEXT_PUBLIC_API_BASE_URL =
    "http://127.0.0.1:" + (server.address() as AddressInfo).port + "/"
  api = await import("../features/api/client")
})
after(() => {
  server.closeAllConnections()
  server.close()
})
beforeEach(() => {
  received = []
})

function answer(
  status: number,
  type: string | null,
  body: string | Buffer = "",
  headers: Record<string, string> = {}
) {
  handle = (_, response) => {
    response.writeHead(status, {
      ...(type && { "content-type": type }),
      ...headers,
    })
    response.end(body)
  }
}
const features = () => api.requestJson("/f", featuresResponseSchema)
const good = '{"email":true,"social":{"google":true,"github":true}}'
const page = "<!doctype html><title>TrueTeams</title>"

async function fails(
  request: Promise<unknown>,
  kind: string,
  status = 0
): Promise<InstanceType<typeof api.ApiRequestError>> {
  let failure: unknown
  await request.then(
    (value) => assert.fail("accepted " + JSON.stringify(value)),
    (error: unknown) => (failure = error)
  )
  assert.ok(failure instanceof api.ApiRequestError, String(failure))
  assert.deepEqual([failure.kind, failure.status], [kind, status])
  // One attempt only: nothing is retried behind the caller's back.
  assert.equal(received.length <= 1, true)
  return failure
}

test("valid JSON is returned, without fields nobody declared", async () => {
  answer(
    200,
    "application/json; charset=utf-8",
    '{"email":true,"social":{"google":true,"github":false},"extra":1}'
  )
  assert.deepEqual(await features(), {
    email: true,
    social: { google: true, github: false },
  })
  assert.deepEqual(received, [
    { method: "GET", accept: "application/json", body: "" },
  ])
  await api.requestJson("/f", featuresResponseSchema, { body: { a: 1 } })
  assert.deepEqual(
    [received[1]!.method, received[1]!.body],
    ["POST", '{"a":1}']
  )
})

test("a page is never data, even with status 200", async (t) => {
  t.mock.method(console, "error", () => {})
  answer(200, "text/html; charset=utf-8", page)
  await fails(features(), "contract")
  received = []
  await fails(api.requestVoid("/v"), "contract")
  received = []
  await fails(api.requestFile("/x"), "contract")
  received = []
  // The same page, labelled as JSON.
  answer(200, "application/json", page)
  await fails(features(), "contract")
})

test("JSON that is broken, mislabelled or incomplete is refused", async (t) => {
  const log = t.mock.method(console, "error", () => {})
  for (const [type, body] of [
    ["application/json", '{"email":tr'],
    ["application/json", ""],
    ["text/plain", good],
    [null, good],
    ["application/json", "{}"],
    ["application/json", '{"email":"secret-value"}'],
    ["application/json", "null"],
    ["application/json", "[]"],
  ] as const) {
    received = []
    answer(200, type, body)
    await fails(features(), "contract")
  }
  received = []
  answer(204, null)
  await fails(features(), "contract")
  // The console names the field, not what was in it.
  const logged = JSON.stringify(log.mock.calls.map((call) => call.arguments))
  assert.match(logged, /email/)
  assert.doesNotMatch(logged, /secret-value/)
})

test("null is accepted only where it is documented", async () => {
  answer(200, "application/json", "null")
  assert.equal(await api.requestJson("/s", sessionSchema), null)
})

test("no content means 204 and nothing else", async () => {
  answer(204, null)
  assert.equal(await api.requestVoid("/v", { method: "DELETE" }), undefined)
  received = []
  answer(200, "application/json", "{}")
  await fails(api.requestVoid("/v"), "contract")
})

test("files arrive whole, with a type the API serves", async () => {
  const bytes = Buffer.from([0x89, 0x50, 0, 255, 10])
  answer(200, "image/png", bytes)
  const file = await api.requestFile("/x")
  assert.equal(file.type, "image/png")
  assert.deepEqual(Buffer.from(await file.arrayBuffer()), bytes)
  received = []
  answer(200, "image/svg+xml", "<svg/>")
  await fails(api.requestFile("/x"), "contract")
})

test("redirects are not followed", async () => {
  for (const status of [301, 302, 303, 307, 308]) {
    received = []
    answer(status, null, "", { location: "/sign-in" })
    await fails(features(), "contract")
    assert.equal(received.length, 1)
  }
})

test("the server's own error is passed on", async () => {
  const error = { code: "conflict", message: "Changed.", requestId: "r-1" }
  assert.ok(apiErrorSchema.safeParse(error).success)
  answer(409, "application/json", JSON.stringify(error))
  const failure = await fails(features(), "http", 409)
  assert.deepEqual(
    [failure.message, failure.code, failure.requestId, failure.uncertain],
    ["Changed.", "conflict", "r-1", false]
  )
  // Better Auth sends less.
  received = []
  answer(401, "application/json", '{"message":"Invalid password"}')
  assert.equal(
    (await fails(features(), "http", 401)).message,
    "Invalid password"
  )
})

test("an error without a usable body still has its status", async () => {
  for (const [type, body] of [
    ["text/html", page],
    ["application/json", "{"],
    ["application/json", '{"message":{"html":"<b>"}}'],
    [null, ""],
  ] as const) {
    received = []
    answer(502, type, body)
    const failure = await fails(features(), "http", 502)
    assert.equal(failure.message, "The request failed. Try again.")
    assert.equal(failure.uncertain, true)
  }
  received = []
  answer(429, "application/json", '{"message":"x"}')
  assert.match((await fails(features(), "http", 429)).message, /Too many/)
})

test("a lost connection, a slow server and a cancelled request", async (t) => {
  handle = (request) => request.socket.destroy()
  await fails(features(), "network")

  received = []
  // The body stops halfway.
  handle = (request, response) => {
    response.writeHead(200, {
      "content-type": "application/json",
      "content-length": "50",
    })
    response.write('{"email":')
    setTimeout(() => request.socket.destroy(), 20)
  }
  await fails(features(), "network")

  received = []
  handle = () => {}
  const leave = new AbortController()
  setTimeout(() => leave.abort(), 20)
  await fails(
    api.requestJson("/f", featuresResponseSchema, { signal: leave.signal }),
    "cancelled"
  )

  received = []
  const real = AbortSignal.timeout.bind(AbortSignal)
  const limits: number[] = []
  t.mock.method(AbortSignal, "timeout", (ms: number) => {
    limits.push(ms)
    return real(20)
  })
  await fails(features(), "timeout")
  received = []
  await fails(api.requestVoid("/v", { body: {} }), "timeout")
  // A write gets longer than a read.
  assert.deepEqual(limits, [20_000, 60_000])
})

test("only a write without a clear answer is called uncertain", async () => {
  const write = () =>
    api.confirmWrite(api.requestVoid("/v", { method: "DELETE" }))
  for (const status of [500, 502, 503]) {
    received = []
    answer(status, "application/json", '{"message":"Something went wrong."}')
    const failure = await fails(write(), "http", status)
    assert.match(failure.message, /Could not confirm/)
  }
  for (const status of [400, 403, 404, 409]) {
    received = []
    answer(status, "application/json", '{"message":"No."}')
    assert.equal((await fails(write(), "http", status)).message, "No.")
  }
  received = []
  answer(200, "text/html", page)
  assert.match((await fails(write(), "contract")).message, /Could not confirm/)
})

test("the web server's own /api answers with JSON", async () => {
  const route = await import("../app/api/[...path]/route")
  for (const method of ["GET", "POST", "PUT", "PATCH", "DELETE"] as const) {
    const response = route[method]()
    assert.equal(response.status, 404)
    assert.match(response.headers.get("content-type")!, /^application\/json/)
    apiErrorSchema.parse(await response.json())
  }
})
