import type { WorkspaceSnapshot } from "@trueteams/api-contracts"
import type { Dashboard, Member, Workspace } from "../model"
import type { Invitation } from "../modules"
import { readLocal } from "./api-preferences"

export type InvitationRow = {
  id: string
  email: string
  role: string | null
  status: string
  expiresAt: string
  createdAt?: string
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** Turns what the API sends into the shape the screens use. */
export function toDashboard(
  workspace: Workspace,
  snapshot: WorkspaceSnapshot,
  invitations: InvitationRow[]
): Dashboard {
  const members: Member[] = snapshot.members.map((m) => ({
    id: m.userId,
    name: m.name,
    role: capital(m.role),
    ...(m.image ? { image: m.image } : {}),
  }))
  const viewer = members.find((m) => m.id === snapshot.viewerId)
  if (!viewer) throw new Error("Not a member of this workspace")
  const local = readLocal(workspace.id, viewer.id)
  return {
    workspace,
    members,
    viewer,
    hidden: local.hidden,
    preferences: { displayName: viewer.name, muted: local.muted },
    projects: snapshot.projects.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      accent: p.accent,
      archived: p.archived,
      members: p.memberIds,
      // An API from before lists existed sends none.
      lists: p.lists ?? [],
      listOwners: p.listOwners ?? {},
    })),
    tasks: snapshot.tasks.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      project: t.projectId,
      owner: t.assigneeId,
      helpers: t.coAssigneeIds,
      start: t.start,
      due: t.due,
      stage: t.stage,
      priority: t.priority,
      labels: t.labels,
      done: t.stage === "Done",
      subtasks: snapshot.subtasks
        .filter((s) => s.taskId === t.id)
        .map((s) => ({ id: s.id, title: s.title, done: s.done })),
      // An API from before files existed sends none.
      attachments: (snapshot.attachments ?? [])
        .filter((a) => a.taskId === t.id)
        .map((a) => ({ id: a.id, name: a.name, type: a.type, size: a.size })),
      comments: snapshot.comments
        .filter((c) => c.taskId === t.id)
        .map((c) => ({
          id: c.id,
          author: c.authorId,
          body: c.text,
          time: Date.parse(c.createdAt),
        })),
    })),
    activity: snapshot.activity.map((a) => ({
      id: a.id,
      actor: a.actorId,
      action: a.action === "commented" ? "commented on" : a.action,
      task: a.taskId,
      time: Date.parse(a.createdAt),
      read: a.read,
    })),
    invitations: invitations
      .filter(
        (i) =>
          i.status === "pending" &&
          // An expired one is hidden once the person has a newer link.
          (Date.parse(i.expiresAt) > Date.now() ||
            !invitations.some(
              (other) =>
                other.email === i.email &&
                other.status === "pending" &&
                Date.parse(other.expiresAt) > Date.now()
            ))
      )
      .map((i) => ({
        id: i.id,
        email: i.email,
        role: capital(i.role ?? "member") as Invitation["role"],
        time: Date.parse(i.createdAt ?? i.expiresAt),
        expired: Date.parse(i.expiresAt) <= Date.now(),
      })),
    documents: snapshot.documents.map((d) => ({
      id: d.id,
      title: d.title,
      body: d.body,
      project: d.projectId ?? "",
      updated: Date.parse(d.updatedAt),
    })),
    timeEntries: snapshot.time.map((e) => ({
      id: e.id,
      task: e.taskId,
      day: e.day,
      minutes: e.minutes,
      note: e.note,
    })),
    timer: snapshot.timer
      ? {
          task: snapshot.timer.taskId,
          started: Date.parse(snapshot.timer.startedAt),
        }
      : null,
    issues: snapshot.issues.map((i) => ({
      id: i.id,
      title: i.title,
      description: i.description,
      severity: i.severity,
      status: i.status,
      owner: i.assigneeId,
      project: i.projectId ?? "",
      task: i.taskId ?? "",
      created: Date.parse(i.createdAt),
    })),
    testCases: snapshot.tests.map((t) => ({
      id: t.id,
      title: t.title,
      steps: t.steps,
      project: t.projectId ?? "",
      result: t.result,
    })),
  }
}
