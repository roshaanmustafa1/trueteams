import assert from "node:assert/strict"
import { test } from "node:test"
import { allSeen, countsOf, withSeen } from "@/features/dashboard/layout/counts"
import { localDay, type Dashboard } from "@/features/dashboard/model"
import { previewProvider } from "@/features/preview/data"

const load = () => previewProvider.load("preview")
const today = localDay()
const note = (id: string, project: string) => ({
  id,
  project,
  title: id,
  body: "",
  updated: 1,
})

test("nothing is new on the first visit", async () => {
  const data = await load()
  const counts = countsOf(data, "web", allSeen(data), today)
  for (const page of ["Documents", "Activity", "Team", "Projects"])
    assert.equal(counts[page], 0)
})

test("new things count until their page is opened", async () => {
  const before = await load()
  const seen = allSeen(before)
  const [member, project, entry] = [
    before.members[1]!,
    before.projects[0]!,
    before.tasks[0]!,
  ]
  const data: Dashboard = {
    ...before,
    documents: [...before.documents, note("a", "web"), note("b", "ios")],
    members: [...before.members, { ...member, id: "new" }],
    projects: [...before.projects, { ...project, id: "new" }],
    activity: [
      ...before.activity,
      ...[member.id, before.viewer.id].map((actor) => ({
        id: "new-" + actor,
        actor,
        action: "completed",
        task: entry.id,
        time: seen.activity + 1,
        read: false,
      })),
    ],
  }
  const count = (page: string, known = seen) =>
    countsOf(data, "web", known, today)[page]
  assert.equal(count("Documents"), 2)
  assert.equal(count("Team"), 1)
  assert.equal(count("Projects"), 1)
  assert.equal(count("Activity"), 1, "the viewer's own activity is not new")
  for (const page of ["Documents", "Team", "Projects", "Activity"] as const)
    assert.equal(count(page, withSeen(seen, data, page)), 0)
  // A project's own pages show only its part.
  const tab = withSeen(seen, data, { project: "web", tab: "Documents" })
  assert.equal(count("Documents", tab), 1)
  assert.equal(count("Projects", withSeen(seen, data, { project: "new" })), 0)
  assert.equal(withSeen(seen, data, "Reports"), seen)
})

test("one project page marks both the project and its documents", async () => {
  const before = await load()
  const project = { ...before.projects[0]!, id: "new" }
  const data = {
    ...before,
    projects: [...before.projects, project],
    documents: [...before.documents, note("a", "new")],
  }
  const seen = withSeen(allSeen(before), data, {
    project: "new",
    tab: "Documents",
  })
  const counts = countsOf(data, "web", seen, today)
  assert.equal(counts.Projects, 0)
  assert.equal(counts.Documents, 0)
})

test("work counts only while it waits for the viewer", async () => {
  const before = await load()
  const me = before.viewer.id
  const base = { ...before.tasks[0]!, helpers: [], done: false, due: today }
  const issue = {
    title: "",
    description: "",
    severity: "Low" as const,
    project: "web",
    task: "",
    created: 1,
  }
  const data: Dashboard = {
    ...before,
    tasks: [
      { ...base, id: "1", owner: me, project: "web" },
      { ...base, id: "2", owner: "x", helpers: [me], project: "ios" },
      { ...base, id: "3", owner: me, project: "web", due: localDay(3) },
      { ...base, id: "4", owner: me, project: "web", done: true },
      { ...base, id: "5", owner: "x", project: "web" },
    ],
    issues: [
      { ...issue, id: "1", owner: me, status: "Open" },
      { ...issue, id: "2", owner: me, status: "Resolved" },
      { ...issue, id: "3", owner: "x", status: "Open" },
    ],
  }
  const counts = countsOf(data, "web", allSeen(data), today)
  assert.equal(counts.Overview, 2)
  assert.equal(counts["Kanban board"], 2)
  assert.equal(counts.QA, 1)
})
