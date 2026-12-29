import type { WorkspaceSnapshot } from "@trueteams/api-contracts"
import { base64Of } from "@/lib/files"
import { ApiRequestError, request } from "../../api/client"
import { localDay, type Change, type Dashboard } from "../model"
import { readLocal, writeLocal } from "./api-preferences"

/** The last data loaded for a workspace; edits send its versions back. */
export type Loaded = { snapshot: WorkspaceSnapshot; data: Dashboard }

const upload = (file: { name: string; url: string }) => ({
  name: file.name,
  data: base64Of(file.url),
})

const paths = {
  documents: "documents",
  timeEntries: "time-entries",
  issues: "issues",
  testCases: "test-cases",
} as const

/** Sends one change to the server. */
export async function sendChange(
  id: string,
  { snapshot, data }: Loaded,
  change: Change
) {
  const base = "/api/v1/workspaces/" + id
  const post = (path: string, body: unknown = {}) =>
    request(base + path, { body })
  const patch = (path: string, body: unknown) =>
    request(base + path, { method: "PATCH", body })
  const remove = (path: string) => request(base + path, { method: "DELETE" })
  const save = (path: string, item: string | undefined, body: object) =>
    item ? patch(path + "/" + item, body) : post(path, body)
  const version = (items: { id: string; version: number }[], item: string) => {
    const found = items.find((entry) => entry.id === item)
    if (!found) throw new ApiRequestError("This item no longer exists.", 404)
    return found.version
  }
  const task = (item: string, body: object) =>
    patch("/tasks/" + item, {
      version: version(snapshot.tasks, item),
      ...body,
    })

  switch (change.type) {
    case "create":
    case "edit": {
      const f = change.fields
      const body = {
        title: f.title,
        projectId: f.project,
        assigneeId: f.owner,
        due: f.due,
        ...(f.dueDefaulted && { dueDefaulted: true }),
        stage: f.stage,
        priority: f.priority,
        labels: f.labels.map((label) => label.trim()).filter(Boolean),
        ...(f.helpers && { coAssigneeIds: f.helpers }),
        ...(f.start !== undefined && { start: f.start }),
        ...(f.description !== undefined && { description: f.description }),
      }
      if (change.type === "edit") return task(change.id, body)
      const made = (await post("/tasks", body)) as { id: string }
      for (const title of f.checklist ?? [])
        await post("/tasks/" + made.id + "/subtasks", { title })
      for (const file of f.files ?? [])
        await post("/tasks/" + made.id + "/attachments", upload(file))
      return made
    }
    case "delete-task":
      return remove("/tasks/" + change.id)
    case "toggle": {
      const done = data.tasks.find((t) => t.id === change.id)?.done
      return task(change.id, { stage: done ? "To do" : "Done" })
    }
    case "schedule":
      return task(change.id, {
        due: change.due,
        ...(change.start ? { start: change.start } : {}),
      })
    case "move": {
      const column = data.tasks.filter(
        (t) => t.stage === change.stage && t.id !== change.id
      )
      const anchor = column.findIndex((t) => t.id === change.anchor)
      const before =
        anchor < 0 ? undefined : column[anchor + Number(!!change.after)]?.id
      return post("/tasks/" + change.id + "/move", {
        stage: change.stage,
        ...(before ? { beforeId: before } : {}),
      })
    }
    case "bulk": {
      const { stage, owner, priority } = change.fields
      return post("/tasks/bulk", {
        ids: change.ids,
        ...(stage ? { stage } : {}),
        ...(owner ? { assigneeId: owner } : {}),
        ...(priority ? { priority } : {}),
      })
    }
    case "description":
      return task(change.id, { description: change.description })
    case "comment":
      return post("/tasks/" + change.id + "/comments", { text: change.body })
    case "attach":
      for (const file of change.files)
        await post("/tasks/" + change.id + "/attachments", upload(file))
      return
    case "detach":
      return remove("/tasks/" + change.id + "/attachments/" + change.attachment)
    case "add-subtask":
      return post("/tasks/" + change.id + "/subtasks", { title: change.title })
    case "toggle-subtask": {
      const item = snapshot.subtasks.find((s) => s.id === change.subtask)
      return patch("/tasks/" + change.id + "/subtasks/" + change.subtask, {
        done: !item?.done,
      })
    }
    case "remove-subtask":
      return remove("/tasks/" + change.id + "/subtasks/" + change.subtask)
    case "add-list":
      return post("/projects/" + change.id + "/lists", { name: change.name })
    case "rename-list":
      return patch("/projects/" + change.id + "/lists", {
        name: change.name,
        newName: change.newName,
      })
    case "delete-list":
      return post("/projects/" + change.id + "/lists/delete", {
        name: change.name,
      })
    case "create-project":
    case "edit-project": {
      const { members, ...fields } = change.fields
      const body = { ...fields, ...(members && { memberIds: members }) }
      return change.type === "create-project"
        ? post("/projects", body)
        : patch("/projects/" + change.id, body)
    }
    case "archive-project":
      return patch("/projects/" + change.id, { archived: change.archived })
    case "delete-project":
      return remove("/projects/" + change.id)
    case "invite":
      return request("/api/auth/organization/invite-member", {
        body: {
          email: change.email.trim(),
          role: change.role.toLowerCase(),
          organizationId: id,
        },
      })
    case "remove":
      return change.collection === "invitations"
        ? request("/api/auth/organization/cancel-invitation", {
            body: { invitationId: change.id },
          })
        : remove("/" + paths[change.collection] + "/" + change.id)
    case "save-document": {
      const { title, body, project } = change.fields
      return save("/documents", change.id, {
        title,
        body,
        projectId: project || null,
        ...(change.id
          ? { version: version(snapshot.documents, change.id) }
          : {}),
      })
    }
    case "save-time": {
      const { task: taskId, day, minutes, note } = change.fields
      return save("/time-entries", change.id, {
        taskId,
        day,
        minutes,
        note,
      })
    }
    case "save-issue": {
      const f = change.fields
      return save("/issues", change.id, {
        title: f.title,
        description: f.description,
        severity: f.severity,
        status: f.status,
        assigneeId: f.owner,
        projectId: f.project || null,
        taskId: f.task || null,
        ...(change.id ? { version: version(snapshot.issues, change.id) } : {}),
      })
    }
    case "save-test": {
      const { title, steps, project } = change.fields
      return save("/test-cases", change.id, {
        title,
        steps,
        projectId: project || null,
      })
    }
    case "test-result":
      return patch("/test-cases/" + change.id, { result: change.result })
    case "start-timer":
      return post("/timer", { taskId: change.task })
    case "stop-timer":
      return post("/timer/stop", { day: localDay() })
    case "discard-timer":
      return remove("/timer")
    case "set-read":
      return patch("/notifications/" + change.id, { read: change.read })
    case "read":
      return post("/notifications/read-all")
    case "layout":
    case "preferences": {
      if (
        change.type === "preferences" &&
        !change.preferences.displayName.trim()
      )
        throw new ApiRequestError("Enter your name.", 400)
      const local = readLocal(id, data.viewer.id)
      if (change.type === "layout") local.hidden = change.hidden
      else local.muted = change.preferences.muted
      writeLocal(id, data.viewer.id, local)
      if (change.type !== "preferences") return
      const name = change.preferences.displayName.trim()
      if (name !== data.viewer.name)
        await request("/api/auth/update-user", { body: { name } })
      return
    }
  }
}
