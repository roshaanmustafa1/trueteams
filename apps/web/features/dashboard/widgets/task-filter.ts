import { localDay, type Task } from "../model"

/** What "My tasks" can show: its own three tabs, or one of the tiles above. */
export type TaskFilter =
  "Open" | "Done" | "All" | "Overdue" | "Due today" | "Next 7 days"

export function matches(task: Task, filter: TaskFilter): boolean {
  if (filter === "All") return true
  if (filter === "Done") return task.done
  if (task.done) return false
  const today = localDay()
  if (filter === "Overdue") return task.due < today
  if (filter === "Due today") return task.due === today
  if (filter === "Next 7 days")
    return task.due > today && task.due <= localDay(7)
  return true
}
