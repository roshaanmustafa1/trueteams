import { SegmentedControl } from "@/components/ui/segmented-control"
import { CircleCheckIcon, CircleIcon } from "@/components/icons/hover-icons"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../context"
import { dueLabel, localDay, type Task } from "../model"
import { Card } from "@/components/ui/card"
import { Empty } from "@/components/ui/empty"
import { tones } from "../tones"
import { useTranslation } from "react-i18next"

export function TaskRow({
  task,
  showOwner = false,
}: {
  task: Task
  showOwner?: boolean
}) {
  const { t: tr } = useTranslation()
  const { data, open, save } = useWorkspace()
  const project = data.projects.find((p) => p.id === task.project)
  const member = data.members.find((m) => m.id === task.owner)
  return (
    <div className="flex items-center gap-2 border-t py-3 text-sm">
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={tr(task.done ? "Reopen {{name}}" : "Complete {{name}}", {
          name: task.title,
        })}
        onClick={() => save({ type: "toggle", id: task.id })}
      >
        {task.done ? (
          <CircleCheckIcon className="size-5 text-success" />
        ) : (
          <CircleIcon className="size-5 text-input" />
        )}
      </Button>
      <button
        className="flex min-w-0 flex-1 cursor-pointer flex-wrap items-center justify-between gap-1.5 text-start hover:text-primary"
        onClick={() => open(task)}
      >
        <span
          className={cn(
            "min-w-0 font-medium wrap-anywhere",
            task.done && "text-muted-foreground line-through"
          )}
        >
          {task.title}
        </span>
        <span
          className={cn(
            "rounded-md px-2 py-1 text-xs",
            tones[project?.accent ?? "info"]
          )}
        >
          {showOwner ? member?.name : project?.name}
        </span>
      </button>
      <span
        className={cn(
          "w-18 shrink-0 text-end text-xs text-muted-foreground",
          !task.done && task.due < localDay() && "font-medium text-destructive",
          !task.done && task.due === localDay() && "font-medium text-warning"
        )}
      >
        {dueLabel(task.due)}
      </span>
    </div>
  )
}
export function TaskList({
  tasks,
  title,
  compact = false,
  showOwner = false,
}: {
  tasks: Task[]
  title: string
  compact?: boolean
  showOwner?: boolean
}) {
  const { t: tr } = useTranslation()
  const [tab, setTab] = useState("Open")
  const filtered = tasks
    .filter((t) => tab === "All" || t.done === (tab === "Done"))
    .sort((a, b) => a.due.localeCompare(b.due))
  return (
    <Card
      title={tr(title)}
      action={
        <SegmentedControl
          quiet
          options={["Open", "Done", "All"].map((label) => ({
            value: label,
            label: tr(label),
          }))}
          value={tab}
          onChange={setTab}
        />
      }
    >
      {filtered.slice(0, compact ? 5 : undefined).map((t) => (
        <TaskRow key={t.id} task={t} showOwner={showOwner} />
      ))}
      {!filtered.length && <Empty>{tr("No tasks in this view.")}</Empty>}
    </Card>
  )
}
