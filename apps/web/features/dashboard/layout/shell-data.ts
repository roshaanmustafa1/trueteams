import type { Dashboard } from "../model"
import { canManage } from "../modules"
import { notificationsFor } from "../notifications"

/** Everything the header and sidebar show, the same on every page. */
export function shellOf(data: Dashboard, board: string | undefined) {
  const project = data.projects.find((p) => p.id === board)
  const active = data.projects.filter((p) => !p.archived)
  const tasks = project
    ? data.tasks.filter((t) => t.project === project.id)
    : data.tasks
  const { id, name, role, image } = data.viewer
  return {
    workspace: data.workspace.name,
    viewer: { id, name, image: image ?? null },
    manager: canManage(role),
    /** The open project, or the one that was open last. */
    project: project && {
      id: project.id,
      name: project.name,
      accent: project.accent,
      image: project.image ?? null,
    },
    /** There is no other project to choose. */
    solo: active.length === 1 && active[0] === project,
    projects: active.length > 0,
    percent: tasks.length
      ? Math.round((tasks.filter((t) => t.done).length / tasks.length) * 100)
      : 0,
    unread: notificationsFor(data).filter((a) => !a.read).length,
  }
}
