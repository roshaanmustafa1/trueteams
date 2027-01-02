// How saving behaves when the server, or only part of the work, fails.
import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { createServer } from "node:http"
import type { AddressInfo } from "node:net"
import { after, before, beforeEach, test } from "node:test"
import type { WorkspaceSnapshot } from "@trueteams/api-contracts"
import type { Change, DashboardProvider } from "../features/dashboard/model"

const [ws, me, project, task, doc] = Array.from({ length: 5 }, randomUUID)
const now = "2027-01-10T08:00:00.000Z"
const organization = { id: ws!, name: "Team", slug: "team", createdAt: now }
const owned = { workspaceId: ws!, createdAt: now }
const document = {
  id: doc!,
  ...owned,
  title: "Brief",
  body: "",
  projectId: null,
  authorId: me!,
  version: 3,
  updatedAt: now,
}
const card = {
  id: task!,
  ...owned,
  projectId: project!,
  assigneeId: me!,
  coAssigneeIds: [],
  title: "Header",
  description: "",
  start: "2027-01-10",
  due: "2027-01-10",
  stage: "To do",
  priority: "Medium" as const,
  labels: [],
  position: 1,
  completedAt: null,
  version: 7,
  updatedAt: now,
}
const snapshot = {
  viewerId: me!,
  members: [{ userId: me!, name: "Owner", image: null, role: "owner" }],
  projects: [
    {
      id: project!,
      ...owned,
      name: "Site",
      description: "",
      accent: "info",
      image: null,
      archived: false,
      memberIds: [],
      lists: [],
      listOwners: {},
    },
  ],
  tasks: [card],
  finished: [],
  subtasks: [],
  comments: [],
  attachments: [],
  activity: [],
  documents: [document],
  time: [],
  issues: [],
  tests: [],
  timer: null,
} as unknown as WorkspaceSnapshot

type Answer = [status: number, body?: unknown] | "page" | "cut"
/** What each request gets; the last answer of a list repeats. */
let answers: Record<string, Answer[]> = {}
let calls: { key: string; body: Record<string, unknown> }[] = []
const server = createServer((request, response) => {
  let text = ""
  request.on("data", (part) => (text += part))
  request.on("end", () => {
    const path = request
      .url!.split("?")[0]!
      .replace("/api/v1/workspaces/" + ws, "")
      .replace("/api/auth/organization", "")
    const key = request.method + " " + path
    calls.push({ key, body: text ? JSON.parse(text) : {} })
    const list = answers[key] ?? [[404, { message: "No answer for " + key }]]
    const next = list.length > 1 ? list.shift()! : list[0]!
    if (next === "cut") return request.socket.destroy()
    if (next === "page") {
      response.writeHead(200, { "content-type": "text/html" })
      return response.end("<!doctype html>")
    }
    const [status, body] = next
    if (body === undefined) return response.writeHead(status).end()
    response.writeHead(status, { "content-type": "application/json" })
    response.end(JSON.stringify(body))
  })
})
let provider: DashboardProvider
const count = (key: string) => calls.filter((c) => c.key === key).length

before(async () => {
  const kept = new Map<string, string>()
  Object.assign(globalThis, {
    localStorage: {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
    },
    document: { addEventListener() {}, removeEventListener() {} },
  })
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done))
  process.env.NEXT_PUBLIC_API_BASE_URL =
    "http://127.0.0.1:" + (server.address() as AddressInfo).port
  provider = (await import("../features/dashboard/data/api-provider"))
    .apiProvider
})
after(() => {
  server.closeAllConnections()
  server.close()
})
beforeEach(async () => {
  answers = {
    "GET /api/auth/get-session": [
      [
        200,
        {
          user: {
            id: me,
            name: "Owner",
            email: "a@example.com",
            emailVerified: true,
            createdAt: now,
          },
        },
      ],
    ],
    "GET /list": [[200, [organization]]],
    "GET /list-invitations": [[200, []]],
    "GET /snapshot": [[200, snapshot]],
  }
  await provider.connect!()
  await provider.load(ws!)
  calls = []
})

const comment: Change = { type: "comment", id: task!, body: "Hi" }
const savedComment = {
  id: randomUUID(),
  ...owned,
  taskId: task,
  authorId: me,
  text: "Hi",
}

test("a saved change is a success even if refreshing fails", async () => {
  answers[`POST /tasks/${task}/comments`] = [[201, savedComment]]
  for (const lost of ["cut", "page", [500, { message: "x" }]] as Answer[]) {
    answers["GET /snapshot"] = [lost]
    calls = []
    const saved = await provider.update(ws!, comment)
    assert.equal(saved.data, undefined)
    assert.match(saved.warning!, /was saved, but/)
    assert.equal(count(`POST /tasks/${task}/comments`), 1)
  }
})

test("a refused change is a failure and is not repeated", async () => {
  for (const status of [400, 403, 404]) {
    answers[`POST /tasks/${task}/comments`] = [[status, { message: "No." }]]
    calls = []
    await assert.rejects(provider.update(ws!, comment), { message: "No." })
    assert.deepEqual(
      calls.map((c) => c.key),
      [`POST /tasks/${task}/comments`]
    )
  }
})

test("a change with no clear answer says so, once, and refreshes", async () => {
  for (const lost of ["cut", "page", [500, { message: "x" }]] as Answer[]) {
    answers[`POST /tasks/${task}/comments`] = [lost]
    calls = []
    let refreshed = 0
    const stop = provider.subscribe(ws!, () => refreshed++)
    await assert.rejects(provider.update(ws!, comment), {
      message: /Could not confirm that this was saved/,
    })
    stop()
    assert.equal(count(`POST /tasks/${task}/comments`), 1)
    assert.equal(refreshed, 1)
  }
})

test("a conflict keeps its message and refreshes", async () => {
  answers[`PATCH /documents/${doc}`] = [
    [409, { code: "conflict", message: "Changed by someone.", requestId: "r" }],
  ]
  let refreshed = 0
  const stop = provider.subscribe(ws!, () => refreshed++)
  await assert.rejects(
    provider.update(ws!, {
      type: "save-document",
      id: doc!,
      version: 2,
      fields: { title: "Mine", body: "", project: "" },
    }),
    { message: "Changed by someone.", status: 409 }
  )
  stop()
  assert.equal(refreshed, 1)
  // The version from when the form opened, not the newest one loaded.
  assert.equal(calls[0]!.body.version, 2)
})

test("the server's answer is applied without loading everything", async () => {
  answers[`PATCH /documents/${doc}`] = [
    [200, { ...document, title: "New", version: 4 }],
  ]
  answers[`DELETE /documents/${doc}`] = [[204]]
  const saved = await provider.update(ws!, {
    type: "save-document",
    id: doc!,
    fields: { title: "New", body: "", project: "" },
  })
  assert.deepEqual(
    saved.data!.documents.map((d) => [d.title, d.version]),
    [["New", 4]]
  )
  const removed = await provider.update(ws!, {
    type: "remove",
    collection: "documents",
    id: doc!,
  })
  assert.deepEqual(removed.data!.documents, [])
  assert.equal(count("GET /snapshot"), 0)
})

test("the same change twice at once is sent once", async () => {
  answers[`POST /tasks/${task}/comments`] = [[201, savedComment]]
  const both = [comment, { ...comment }].map((c) => provider.update(ws!, c))
  await Promise.all(both)
  assert.equal(count(`POST /tasks/${task}/comments`), 1)
  // Later it is a new change.
  await provider.update(ws!, comment)
  assert.equal(count(`POST /tasks/${task}/comments`), 2)
})

test("a task whose checklist fails is still a created task", async () => {
  answers["POST /tasks"] = [[201, card]]
  answers[`POST /tasks/${task}/subtasks`] = [[500, { message: "x" }]]
  const saved = await provider.update(ws!, {
    type: "create",
    fields: {
      title: "Header",
      project: project!,
      owner: me!,
      due: "2027-01-10",
      stage: "To do",
      priority: "Medium",
      labels: [],
      checklist: ["Logo"],
    },
  })
  assert.match(saved.warning!, /task was created, but/)
  assert.equal(count("POST /tasks"), 1)
})

test("files after a failed one are reported, the saved ones kept", async () => {
  const file = { name: "a.txt", type: "text/plain", size: 2 }
  const url = "data:text/plain;base64,aGk="
  answers[`POST /tasks/${task}/attachments`] = [
    [201, { id: randomUUID(), ...owned, taskId: task, ...file }],
    [413, { message: "Too large." }],
  ]
  const saved = await provider.update(ws!, {
    type: "attach",
    id: task!,
    files: [
      { ...file, url },
      { ...file, url },
    ],
  })
  assert.match(saved.warning!, /Some of the files/)
  // None saved is a plain failure.
  await assert.rejects(
    provider.update(ws!, {
      type: "attach",
      id: task!,
      files: [{ ...file, url }],
    }),
    { message: "Too large." }
  )
})

test("a workspace change survives a failed list refresh", async () => {
  const other = { ...organization, id: randomUUID(), name: "Second" }
  answers["POST /create"] = [[200, other]]
  answers["GET /list"] = ["cut"]
  assert.equal((await provider.createWorkspace("Second")).id, other.id)
  const names = () => provider.listWorkspaces().map((w) => w.name)
  assert.deepEqual(names(), ["Team", "Second"])
  answers["POST /update"] = [[200, { ...other, name: "Third" }]]
  await provider.renameWorkspace(other.id, "Third")
  assert.deepEqual(names(), ["Team", "Third"])
  answers["POST /delete"] = [[200, other]]
  await provider.deleteWorkspace(other.id)
  assert.deepEqual(names(), ["Team"])
})

test("signed out is told apart from a broken answer", async () => {
  answers["GET /api/auth/get-session"] = [[200, null]]
  await assert.rejects(provider.connect!(), { status: 401 })
  answers["GET /api/auth/get-session"] = ["page"]
  await assert.rejects(provider.connect!(), { kind: "contract" })
})

test("only a refusal to list invitations counts as none", async () => {
  answers["GET /list-invitations"] = [[403, { message: "No." }]]
  assert.deepEqual((await provider.load(ws!)).invitations, [])
  answers["GET /list-invitations"] = [[500, { message: "x" }]]
  await assert.rejects(provider.load(ws!), { status: 500 })
})
