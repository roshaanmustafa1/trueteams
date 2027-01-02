import {
  invitationListSchema,
  notificationPageSchema,
  organizationListSchema,
  organizationSchema,
  sessionSchema,
  snapshotSchema,
  type InvitationRecord,
} from "@trueteams/api-contracts"
import { ApiRequestError, confirmWrite, requestJson } from "../../api/client"
import type {
  Change,
  Dashboard,
  DashboardProvider,
  SavedChange,
  Workspace,
} from "../model"
import { sendChange, type Loaded, type Sent } from "./api-changes"
import { toDashboard } from "./api-snapshot"

type Entry = Loaded & { invitations: InvitationRecord[] }

let workspaces: Workspace[] = []
const loaded = new Map<string, Entry>()
/** How many changes each workspace has had here, to spot an outdated read. */
const writes = new Map<string, number>()
const listeners = new Map<string, Set<() => void>>()
const sending = new Map<string, Promise<SavedChange>>()

async function fetchWorkspaces() {
  workspaces = await requestJson(
    "/api/auth/organization/list",
    organizationListSchema
  )
}

/** Refreshes the list after a saved change, or makes the same change to it. */
async function syncWorkspaces(change: (list: Workspace[]) => Workspace[]) {
  await fetchWorkspaces().catch(() => {
    workspaces = change(workspaces)
  })
}

function keep(id: string, entry: Omit<Entry, "data">): Dashboard {
  const workspace = workspaces.find((w) => w.id === id)
  if (!workspace) throw new Error("Unknown workspace")
  const data = toDashboard(workspace, entry.snapshot, entry.invitations)
  loaded.set(id, { ...entry, data })
  return data
}

async function load(id: string): Promise<Dashboard> {
  if (!workspaces.some((w) => w.id === id)) throw new Error("Unknown workspace")
  const before = writes.get(id)
  const [snapshot, invitations] = await Promise.all([
    requestJson("/api/v1/workspaces/" + id + "/snapshot", snapshotSchema),
    // Only owners and admins may see who has been invited.
    requestJson(
      "/api/auth/organization/list-invitations?organizationId=" + id,
      invitationListSchema
    ).catch((error): InvitationRecord[] => {
      if (error instanceof ApiRequestError && error.status === 403) return []
      throw error
    }),
  ])
  // A change saved meanwhile may be missing from what was read.
  if (writes.get(id) !== before) return load(id)
  return keep(id, { snapshot, invitations })
}

const refresh = (id: string) => listeners.get(id)?.forEach((run) => run())

async function update(id: string, change: Change): Promise<SavedChange> {
  const current = loaded.get(id)
  if (!current) throw new Error("Workspace is not loaded")
  let sent: Sent
  try {
    sent = await confirmWrite(sendChange(id, current, change))
  } catch (error) {
    // Someone else changed it first, or nobody knows whether it was saved:
    // show what the server has now.
    if (
      error instanceof ApiRequestError &&
      (error.status === 409 || error.uncertain)
    )
      refresh(id)
    throw error
  }
  writes.set(id, (writes.get(id) ?? 0) + 1)
  const { apply, warning } = sent
  const latest = loaded.get(id) ?? current
  if (apply)
    return {
      data: keep(id, { ...latest, snapshot: apply(latest.snapshot) }),
      warning,
    }
  try {
    return { data: await load(id), warning }
  } catch {
    // The change itself is saved, so this is not a failure to save.
    return {
      warning:
        warning ??
        "Your change was saved, but the latest data could not be loaded.",
    }
  }
}

export const apiProvider: DashboardProvider = {
  async connect() {
    const session = await requestJson("/api/auth/get-session", sessionSchema)
    if (!session) throw new ApiRequestError("Sign in to continue.", 401)
    await fetchWorkspaces()
  },
  listWorkspaces: () => workspaces,
  async createWorkspace(name) {
    const slug =
      (name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "workspace") +
      "-" +
      crypto.randomUUID().slice(0, 8)
    const created = await confirmWrite(
      requestJson("/api/auth/organization/create", organizationSchema, {
        body: { name: name.trim(), slug },
      })
    )
    await syncWorkspaces((list) => [...list, created])
    return created
  },
  async renameWorkspace(id, name) {
    const renamed = await confirmWrite(
      requestJson("/api/auth/organization/update", organizationSchema, {
        body: { organizationId: id, data: { name: name.trim() } },
      })
    )
    await syncWorkspaces((list) => list.map((w) => (w.id === id ? renamed : w)))
  },
  async deleteWorkspace(id) {
    await confirmWrite(
      requestJson("/api/auth/organization/delete", organizationSchema, {
        body: { organizationId: id },
      })
    )
    loaded.delete(id)
    await syncWorkspaces((list) => list.filter((w) => w.id !== id))
  },
  load,
  update(id, change) {
    // The same change twice at once is one click too many, not two changes.
    const key = id + JSON.stringify(change)
    const running = sending.get(key)
    if (running) return running
    const started = update(id, change).finally(() => sending.delete(key))
    sending.set(key, started)
    return started
  },
  async newest(id) {
    const page = await requestJson(
      "/api/v1/workspaces/" + id + "/notifications?pageSize=1",
      notificationPageSchema
    )
    return page.items[0]?.id
  },
  async reset() {},
  subscribe(id, onChange) {
    const set = listeners.get(id) ?? new Set()
    listeners.set(id, set.add(onChange))
    const visible = () => {
      if (document.visibilityState === "visible") onChange()
    }
    document.addEventListener("visibilitychange", visible)
    return () => {
      set.delete(onChange)
      document.removeEventListener("visibilitychange", visible)
    }
  },
}
