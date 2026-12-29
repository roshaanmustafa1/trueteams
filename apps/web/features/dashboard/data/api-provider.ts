import type { WorkspaceSnapshot } from "@trueteams/api-contracts"
import { ApiRequestError, request } from "../../api/client"
import type { Dashboard, DashboardProvider, Workspace } from "../model"
import { sendChange, type Loaded } from "./api-changes"
import { toDashboard, type InvitationRow } from "./api-snapshot"

let workspaces: Workspace[] = []
const loaded = new Map<string, Loaded>()
const listeners = new Map<string, Set<() => void>>()

async function fetchWorkspaces() {
  const list = await request<Workspace[]>("/api/auth/organization/list")
  workspaces = list.map(({ id, name }) => ({ id, name }))
}

async function load(id: string): Promise<Dashboard> {
  const workspace = workspaces.find((w) => w.id === id)
  if (!workspace) throw new Error("Unknown workspace")
  const [snapshot, invitations] = await Promise.all([
    request<WorkspaceSnapshot>("/api/v1/workspaces/" + id + "/snapshot"),
    // Only owners and admins may see who has been invited.
    request<InvitationRow[]>(
      "/api/auth/organization/list-invitations?organizationId=" + id
    ).catch((error): InvitationRow[] => {
      if (error instanceof ApiRequestError && error.status === 403) return []
      throw error
    }),
  ])
  const data = toDashboard(workspace, snapshot, invitations)
  loaded.set(id, { snapshot, data })
  return data
}

export const apiProvider: DashboardProvider = {
  async connect() {
    const session = await request("/api/auth/get-session")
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
    const created = await request<Workspace>("/api/auth/organization/create", {
      body: { name: name.trim(), slug },
    })
    await fetchWorkspaces()
    return { id: created.id, name: created.name }
  },
  async renameWorkspace(id, name) {
    await request("/api/auth/organization/update", {
      body: { organizationId: id, data: { name: name.trim() } },
    })
    await fetchWorkspaces()
  },
  async deleteWorkspace(id) {
    await request("/api/auth/organization/delete", {
      body: { organizationId: id },
    })
    loaded.delete(id)
    await fetchWorkspaces()
  },
  load,
  async update(id, change) {
    try {
      const current = loaded.get(id)
      if (!current) throw new Error("Workspace is not loaded")
      await sendChange(id, current, change)
    } catch (error) {
      // Someone else changed it first: show what the server has now.
      if (error instanceof ApiRequestError && error.status === 409)
        listeners.get(id)?.forEach((refresh) => refresh())
      throw error
    }
    return load(id)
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
