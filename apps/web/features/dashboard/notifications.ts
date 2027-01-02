import { translate } from "@/lib/i18n"
import type { Dashboard, Member } from "./model"

export function notificationKind(action: string) {
  if (action === "commented on") return "comments"
  if (action === "completed" || action === "reopened") return "completions"
  return "updates"
}
/** Activity on tasks that still exist. */
export function activityOf(data: Dashboard) {
  return data.activity.flatMap((entry) => {
    const task = data.tasks.find((t) => t.id === entry.task)
    return task ? [{ ...entry, on: task, by: actorOf(data, entry.actor) }] : []
  })
}
/** Who did something; people who have left keep a place in the history. */
function actorOf(data: Dashboard, id: string): Member & { left?: boolean } {
  return (
    data.members.find((m) => m.id === id) ?? {
      id,
      name: translate("Former member"),
      role: "Member",
      left: true,
    }
  )
}
/** Teammates' activity, without the kinds the viewer has muted. */
export function notificationsFor(data: Dashboard) {
  return activityOf(data).filter(
    (a) =>
      a.actor !== data.viewer.id &&
      !data.preferences.muted.includes(notificationKind(a.action))
  )
}
