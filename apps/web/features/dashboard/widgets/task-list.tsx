import { FolderIcon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { CircleCheckIcon, CircleIcon } from "@/components/icons/hover-icons"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Empty } from "@/components/ui/empty"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { cn } from "@/lib/utils"
import { ProjectMark } from "../../projects/project-mark"
import { useWorkspace } from "../context"
import { dueLabel, localDay, type Task } from "../model"
import { glass } from "./glass"
import { row } from "./row"
import { matches, type TaskFilter } from "./task-filter"

const tabs = ["Open", "Done", "All"] as const
const shown = 6

function TaskRow({ task }: { task: Task }) {
  const { t: tr } = useTranslation()
  const { data, open, save } = useWorkspace()
  const project = data.projects.find((p) => p.id === task.project)
  const late = !task.done && task.due < localDay()
  const today = !task.done && task.due === localDay()
  return (
    <li className={cn(row, "flex items-center gap-2 text-sm")}>
      <Button
        size="icon-sm"
        variant="ghost"
        className="-ms-1.5 shrink-0"
        aria-label={tr(task.done ? "Reopen {{name}}" : "Complete {{name}}", {
          name: task.title,
        })}
        onClick={() => save({ type: "toggle", id: task.id })}
      >
        {task.done ? (
          <CircleCheckIcon className="size-5 text-success" />
        ) : (
          <CircleIcon className="size-5 text-muted-foreground" />
        )}
      </Button>
      <button
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-2.5 text-start focus-visible:outline-ring"
        onClick={() => open(task)}
      >
        <span className="min-w-0 flex-1 space-y-0.5">
          <span
            className={cn(
              "block font-medium wrap-anywhere",
              task.done && "text-muted-foreground line-through"
            )}
          >
            {task.title}
          </span>
          {project && (
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ProjectMark project={project} className="size-4 rounded-full">
                <FolderIcon className="size-2.5" />
              </ProjectMark>
              <span className="truncate">{project.name}</span>
            </span>
          )}
        </span>
        <span
          className={cn(
            "shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground",
            late && "bg-solid-danger font-medium text-white",
            today && "bg-solid-warning font-medium text-white"
          )}
        >
          {late && <span className="sr-only">{tr("Overdue")} </span>}
          {dueLabel(task.due)}
        </span>
      </button>
    </li>
  )
}

/** The viewer's tasks, soonest first. */
export function TaskList({
  tasks,
  filter,
  onFilter,
}: {
  tasks: Task[]
  filter: TaskFilter
  onFilter: (filter: TaskFilter) => void
}) {
  const { t: tr } = useTranslation()
  const filtered = tasks
    .filter((t) => matches(t, filter))
    .sort((a, b) => a.due.localeCompare(b.due))
  const [all, setAll] = useState(false)
  const rest = all ? 0 : filtered.length - shown
  return (
    <Card
      title="My tasks"
      className={glass}
      action={
        <SegmentedControl<TaskFilter>
          quiet
          label={tr("My tasks")}
          options={tabs.map((value) => ({ value, label: tr(value) }))}
          value={filter}
          onChange={onFilter}
        />
      }
    >
      {filtered.length ? (
        <ul>
          {filtered.slice(0, all ? undefined : shown).map((t) => (
            <TaskRow key={t.id} task={t} />
          ))}
        </ul>
      ) : (
        <Empty>{tr("No tasks in this view.")}</Empty>
      )}
      {rest > 0 && (
        <Button
          variant="link"
          size="xs"
          className="mx-auto mt-1 flex"
          onClick={() => setAll(true)}
        >
          {tr("+{{n}} more", { n: rest })}
        </Button>
      )}
    </Card>
  )
}
