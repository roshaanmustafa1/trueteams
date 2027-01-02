import type { View } from "../context"
import { assigneesOf, type Dashboard } from "../model"
import { activityOf } from "../notifications"

/** What one person has already seen of the pages that gain new things. */
export type Seen = {
  documents: string[]
  projects: string[]
  members: string[]
  /** The time of the newest activity seen. */
  activity: number
}

const ids = (items: { id: string }[]) => items.map((item) => item.id)
const newest = (data: Dashboard) =>
  data.activity.reduce((time, entry) => Math.max(time, entry.time), 0)

/** Where a person starts: only what arrives from now on is new. */
export function allSeen(data: Dashboard): Seen {
  return {
    documents: ids(data.documents),
    projects: ids(data.projects),
    members: ids(data.members),
    activity: newest(data),
  }
}

function add(
  seen: Seen,
  key: "documents" | "projects" | "members",
  shown: string[]
): Seen {
  const fresh = shown.filter((id) => !seen[key].includes(id))
  return fresh.length ? { ...seen, [key]: [...seen[key], ...fresh] } : seen
}

/** Adds what the open page shows. The same object if that is nothing new. */
export function withSeen(seen: Seen, data: Dashboard, view: View): Seen {
  if (typeof view === "object") {
    const opened = add(seen, "projects", [view.project])
    if (view.tab !== "Documents") return opened
    const shown = data.documents.filter((d) => d.project === view.project)
    return add(opened, "documents", ids(shown))
  }
  if (view === "Documents") return add(seen, "documents", ids(data.documents))
  if (view === "Projects") return add(seen, "projects", ids(data.projects))
  if (view === "Team") return add(seen, "members", ids(data.members))
  if (view === "Activity" && newest(data) > seen.activity)
    return { ...seen, activity: newest(data) }
  return seen
}

/**
 * The numbers on the sidebar's icons: what waits for the viewer, or what is
 * new since they last opened the page. Pages without either have none.
 */
export function countsOf(
  data: Dashboard,
  board: string | undefined,
  seen: Seen,
  today: string
): Partial<Record<string, number>> {
  const me = data.viewer.id
  const mine = data.tasks.filter((t) => !t.done && assigneesOf(t).includes(me))
  const unseen = (items: { id: string }[], known: string[]) =>
    items.filter((item) => !known.includes(item.id)).length
  return {
    Overview: mine.filter((t) => t.due <= today).length,
    "Kanban board": mine.filter((t) => t.project === board).length,
    Documents: unseen(data.documents, seen.documents),
    QA: data.issues.filter(
      (i) =>
        i.owner === me && (i.status === "Open" || i.status === "In progress")
    ).length,
    Activity: activityOf(data).filter(
      (a) => a.actor !== me && a.time > seen.activity
    ).length,
    Team: unseen(data.members, seen.members),
    Projects: unseen(data.projects, seen.projects),
  }
}
