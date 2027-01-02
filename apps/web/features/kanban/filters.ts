import {
  assigneesOf,
  localDay,
  priorities,
  type Task,
} from "../dashboard/model"

export const defaults = {
  query: "",
  project: "",
  owner: "",
  priority: "",
  label: "",
  due: "",
  stage: "",
  /** One of `statuses`. */
  status: "",
  sort: "Manual",
}
export type Filters = typeof defaults
export const statuses = ["Open", "Overdue", "Completed"] as const
export type Status = (typeof statuses)[number]

/** How many filters narrow the cards, the chosen person included. */
export const activeFilters = (filters: Filters) =>
  Object.entries(filters).filter(([name, value]) => name !== "sort" && value)
    .length

/** Whether a card counts as open, overdue or completed. */
export function hasStatus(
  task: Pick<Task, "done" | "due">,
  status: string
): boolean {
  if (status === "Completed") return task.done
  return !task.done && (status !== "Overdue" || task.due < localDay())
}

/** keep is the card being edited, which stays visible under any filter. */
export function filterTasks(tasks: Task[], f: Filters, keep?: string) {
  const today = localDay()
  const matches = (t: Task) =>
    (!f.project || t.project === f.project) &&
    (!f.owner || assigneesOf(t).includes(f.owner)) &&
    (!f.priority || t.priority === f.priority) &&
    (!f.stage || t.stage === f.stage) &&
    (!f.status || hasStatus(t, f.status)) &&
    (!f.label || t.labels.includes(f.label)) &&
    (!f.due ||
      (f.due === "Today"
        ? t.due === today
        : f.due === "Overdue"
          ? !t.done && t.due < today
          : t.due >= today && t.due <= localDay(6))) &&
    t.title.toLowerCase().includes(f.query.trim().toLowerCase())
  const visible = tasks.filter((t) => t.id === keep || matches(t))
  if (f.sort === "Due date") visible.sort((a, b) => a.due.localeCompare(b.due))
  if (f.sort === "Priority")
    visible.sort(
      (a, b) => priorities.indexOf(a.priority) - priorities.indexOf(b.priority)
    )
  if (f.sort === "Title") visible.sort((a, b) => a.title.localeCompare(b.title))
  return visible
}
