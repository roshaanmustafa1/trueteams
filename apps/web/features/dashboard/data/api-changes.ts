import {
  authStatusSchema,
  commentSchema,
  documentSchema,
  invitationSchema,
  issueSchema,
  notificationSchema,
  projectSchema,
  subtaskSchema,
  taskAttachmentSchema,
  taskSchema,
  testCaseSchema,
  timeEntrySchema,
  timerSchema,
  type ProjectRecord,
  type Schema,
  type WorkspaceSnapshot,
} from "@trueteams/api-contracts"
import { base64Of } from "@/lib/files"
import { ApiRequestError, requestJson, requestVoid } from "../../api/client"
import { localDay, type Change, type Dashboard, type NewFile } from "../model"
import { readLocal, writeLocal } from "./api-preferences"

/** The last data loaded for a workspace; edits send its versions back. */
export type Loaded = { snapshot: WorkspaceSnapshot; data: Dashboard }

/** A change the server saved. */
export type Sent = {
  /**
   * The same change for the loaded data, made from the server's answer. Left
   * out when the server also changed something the answer does not show.
   */
  apply?: (snapshot: WorkspaceSnapshot) => WorkspaceSnapshot
  /** Part of it failed after the rest was saved. */
  warning?: string
}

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
/** The same collections as the snapshot names them. */
const lists = {
  documents: "documents",
  timeEntries: "time",
  issues: "issues",
  testCases: "tests",
} as const

type Item = { id: string }
/** Replaces an item in its place, or adds a new one at the given end. */
function put<T extends Item>(items: T[], item: T, end: "first" | "last"): T[] {
  if (items.some((entry) => entry.id === item.id))
    return items.map((entry) => (entry.id === item.id ? item : entry))
  return end === "first" ? [item, ...items] : [...items, item]
}
const without = <T extends Item>(items: T[], id: string) =>
  items.filter((entry) => entry.id !== id)

/** Sends one change to the server. */
export async function sendChange(
  id: string,
  { snapshot, data }: Loaded,
  change: Change
): Promise<Sent> {
  const base = "/api/v1/workspaces/" + id
  const post = <T>(path: string, schema: Schema<T>, body: unknown = {}) =>
    requestJson(base + path, schema, { body })
  const patch = <T>(path: string, schema: Schema<T>, body: unknown) =>
    requestJson(base + path, schema, { method: "PATCH", body })
  const remove = (path: string) =>
    requestVoid(base + path, { method: "DELETE" })
  const save = <T>(
    path: string,
    schema: Schema<T>,
    item: string | undefined,
    body: object
  ) =>
    item ? patch(path + "/" + item, schema, body) : post(path, schema, body)
  /** The version the person was looking at, so newer work is not replaced. */
  const version = (
    items: { id: string; version: number }[],
    { id: item, version: seen }: { id: string; version?: number | undefined }
  ) => {
    const found = items.find((entry) => entry.id === item)
    if (!found) throw new ApiRequestError("This item no longer exists.", 404)
    return seen ?? found.version
  }
  const task = (
    item: { id: string; version?: number | undefined },
    body: object
  ) =>
    patch("/tasks/" + item.id, taskSchema, {
      version: version(snapshot.tasks, item),
      ...body,
    })
  const project = (saved: ProjectRecord): Sent => ({
    apply: (s) => ({ ...s, projects: put(s.projects, saved, "last") }),
  })
  const attach = async (taskId: string, file: NewFile): Promise<Sent> => {
    const saved = await post(
      "/tasks/" + taskId + "/attachments",
      taskAttachmentSchema,
      upload(file)
    )
    return {
      apply: (s) => ({ ...s, attachments: put(s.attachments, saved, "last") }),
    }
  }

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
      if (change.type === "edit") {
        await task(change, body)
        return {}
      }
      const made = await post("/tasks", taskSchema, body)
      try {
        for (const title of f.checklist ?? [])
          await post("/tasks/" + made.id + "/subtasks", subtaskSchema, {
            title,
          })
        for (const file of f.files ?? []) await attach(made.id, file)
      } catch {
        // The task exists; reporting a failure would invite a second one.
        return {
          warning:
            "The task was created, but part of its checklist or files was not saved. Open the task to add the rest.",
        }
      }
      return {}
    }
    case "delete-task":
      await remove("/tasks/" + change.id)
      return {}
    case "toggle": {
      const done = data.tasks.find((t) => t.id === change.id)?.done
      await task(change, { stage: done ? "To do" : "Done" })
      return {}
    }
    case "schedule":
      await task(
        { id: change.id },
        { due: change.due, ...(change.start ? { start: change.start } : {}) }
      )
      return {}
    case "move": {
      const column = data.tasks.filter(
        (t) => t.stage === change.stage && t.id !== change.id
      )
      const anchor = column.findIndex((t) => t.id === change.anchor)
      const before =
        anchor < 0 ? undefined : column[anchor + Number(!!change.after)]?.id
      await post("/tasks/" + change.id + "/move", taskSchema, {
        stage: change.stage,
        ...(before ? { beforeId: before } : {}),
      })
      return {}
    }
    case "bulk": {
      const { stage, owner, priority } = change.fields
      await post("/tasks/bulk", taskSchema.array(), {
        ids: change.ids,
        ...(stage ? { stage } : {}),
        ...(owner ? { assigneeId: owner } : {}),
        ...(priority ? { priority } : {}),
      })
      return {}
    }
    case "description":
      await task({ id: change.id }, { description: change.description })
      return {}
    case "comment":
      await post("/tasks/" + change.id + "/comments", commentSchema, {
        text: change.body,
      })
      return {}
    case "attach": {
      const saved: Sent[] = []
      const apply = (s: WorkspaceSnapshot) =>
        saved.reduce((next, sent) => sent.apply?.(next) ?? next, s)
      for (const file of change.files)
        try {
          saved.push(await attach(change.id, file))
        } catch (error) {
          if (!saved.length) throw error
          return {
            warning:
              "Some of the files were not saved. Check the list before adding them again.",
          }
        }
      return { apply }
    }
    case "detach":
      await remove("/tasks/" + change.id + "/attachments/" + change.attachment)
      return {
        apply: (s) => ({
          ...s,
          attachments: without(s.attachments, change.attachment),
        }),
      }
    case "add-subtask":
    case "toggle-subtask": {
      const path = "/tasks/" + change.id + "/subtasks"
      const saved =
        change.type === "add-subtask"
          ? await post(path, subtaskSchema, { title: change.title })
          : await patch(path + "/" + change.subtask, subtaskSchema, {
              done: !snapshot.subtasks.find((s) => s.id === change.subtask)
                ?.done,
            })
      return {
        apply: (s) => ({ ...s, subtasks: put(s.subtasks, saved, "last") }),
      }
    }
    case "remove-subtask":
      await remove("/tasks/" + change.id + "/subtasks/" + change.subtask)
      return {
        apply: (s) => ({ ...s, subtasks: without(s.subtasks, change.subtask) }),
      }
    case "add-list":
      return project(
        await post("/projects/" + change.id + "/lists", projectSchema, {
          name: change.name,
        })
      )
    // These two also change the cards in the list.
    case "rename-list":
      await patch("/projects/" + change.id + "/lists", projectSchema, {
        name: change.name,
        newName: change.newName,
      })
      return {}
    case "delete-list":
      await post("/projects/" + change.id + "/lists/delete", projectSchema, {
        name: change.name,
      })
      return {}
    case "create-project":
    case "edit-project": {
      const { members, ...fields } = change.fields
      const body = { ...fields, ...(members && { memberIds: members }) }
      return project(
        await save(
          "/projects",
          projectSchema,
          change.type === "edit-project" ? change.id : undefined,
          body
        )
      )
    }
    case "archive-project":
      return project(
        await patch("/projects/" + change.id, projectSchema, {
          archived: change.archived,
        })
      )
    case "delete-project":
      await remove("/projects/" + change.id)
      return {
        apply: (s) => ({ ...s, projects: without(s.projects, change.id) }),
      }
    case "invite":
      await requestJson(
        "/api/auth/organization/invite-member",
        invitationSchema,
        {
          body: {
            email: change.email.trim(),
            role: change.role.toLowerCase(),
            organizationId: id,
          },
        }
      )
      return {}
    case "remove": {
      const { collection } = change
      if (collection === "invitations") {
        await requestJson(
          "/api/auth/organization/cancel-invitation",
          invitationSchema,
          { body: { invitationId: change.id } }
        )
        return {}
      }
      await remove("/" + paths[collection] + "/" + change.id)
      const list = lists[collection]
      return {
        apply: (s) => ({ ...s, [list]: without<Item>(s[list], change.id) }),
      }
    }
    case "save-document": {
      const { title, body, project } = change.fields
      const saved = await save("/documents", documentSchema, change.id, {
        title,
        body,
        projectId: project || null,
        ...(change.id && {
          version: version(snapshot.documents, {
            id: change.id,
            version: change.version,
          }),
        }),
      })
      return {
        apply: (s) => ({ ...s, documents: put(s.documents, saved, "first") }),
      }
    }
    case "save-time": {
      const { task: taskId, day, minutes, note } = change.fields
      const saved = await save("/time-entries", timeEntrySchema, change.id, {
        taskId,
        day,
        minutes,
        note,
      })
      return { apply: (s) => ({ ...s, time: put(s.time, saved, "first") }) }
    }
    case "save-issue": {
      const f = change.fields
      const saved = await save("/issues", issueSchema, change.id, {
        title: f.title,
        description: f.description,
        severity: f.severity,
        status: f.status,
        assigneeId: f.owner,
        projectId: f.project || null,
        taskId: f.task || null,
        ...(change.id && {
          version: version(snapshot.issues, {
            id: change.id,
            version: change.version,
          }),
        }),
      })
      return { apply: (s) => ({ ...s, issues: put(s.issues, saved, "first") }) }
    }
    case "save-test":
    case "test-result": {
      const saved = await save(
        "/test-cases",
        testCaseSchema,
        change.id,
        change.type === "test-result"
          ? { result: change.result }
          : {
              title: change.fields.title,
              steps: change.fields.steps,
              projectId: change.fields.project || null,
            }
      )
      return { apply: (s) => ({ ...s, tests: put(s.tests, saved, "first") }) }
    }
    case "start-timer": {
      const timer = await post("/timer", timerSchema, { taskId: change.task })
      return { apply: (s) => ({ ...s, timer }) }
    }
    case "stop-timer": {
      const entry = await post("/timer/stop", timeEntrySchema, {
        day: localDay(),
      })
      return {
        apply: (s) => ({
          ...s,
          timer: null,
          time: put(s.time, entry, "first"),
        }),
      }
    }
    case "discard-timer":
      await remove("/timer")
      return { apply: (s) => ({ ...s, timer: null }) }
    case "set-read": {
      const { read } = await patch(
        "/notifications/" + change.id,
        notificationSchema,
        { read: change.read }
      )
      return {
        apply: (s) => ({
          ...s,
          activity: s.activity.map((a) =>
            a.id === change.id ? { ...a, read } : a
          ),
        }),
      }
    }
    case "read":
      await requestVoid(base + "/notifications/read-all", { body: {} })
      return {
        apply: (s) => ({
          ...s,
          activity: s.activity.map((a) => ({ ...a, read: true })),
        }),
      }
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
      // Hidden widgets never leave this device.
      if (change.type === "layout") return { apply: (s) => s }
      const name = change.preferences.displayName.trim()
      if (name !== data.viewer.name)
        await requestJson("/api/auth/update-user", authStatusSchema, {
          body: { name },
        })
      return {}
    }
  }
}
