import { panel } from "@/components/ui/panel"
import { cn } from "@/lib/utils"
import { FormError } from "@/components/ui/form-error"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { DoneSpark } from "@/components/ui/done-spark"
import { useWorkspace } from "../dashboard/context"
import {
  assigneesOf,
  priorities,
  stagesOf,
  type Task,
} from "../dashboard/model"
import { flyCard } from "../kanban/fly-card"
import { ScheduleForm } from "../views/schedule-form"
import { useTaskAction } from "./use-task-action"
import { useTranslation } from "react-i18next"

export function TaskProperties({ task }: { task: Task }) {
  const { t } = useTranslation()
  const { data, open, save } = useWorkspace()
  const { commit, pending, error } = useTaskAction()
  const project = data.projects.find((p) => p.id === task.project)
  const facts = [
    [
      "Assignees",
      data.members
        .filter((member) => assigneesOf(task).includes(member.id))
        .map((member) => member.name)
        .join(", "),
    ],
    ["Project", project?.name],
  ]
  return (
    <section
      aria-labelledby="task-properties"
      className={cn(panel, "space-y-3 p-4 text-card-foreground")}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 id="task-properties" className="text-sm font-semibold">
          {t("Properties")}
        </h3>
        <Button
          size="xs"
          variant="outline"
          onClick={() => open({ id: task.id, edit: true })}
        >
          {t("Edit task")}
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-xs font-medium">
          {t("Status")}
          <Select
            value={task.stage}
            onChange={(event) => {
              const stage = stagesOf(project).find(
                (name) => name === event.target.value
              )
              if (stage) commit({ type: "move", id: task.id, stage })
            }}
          >
            {stagesOf(project).map((stage) => (
              <option key={stage} value={stage}>
                {t(stage)}
              </option>
            ))}
          </Select>
        </label>
        <label className="grid gap-1 text-xs font-medium">
          {t("Priority")}
          <Select
            value={task.priority}
            onChange={(event) => {
              const priority = priorities.find(
                (name) => name === event.target.value
              )
              if (priority)
                commit({
                  type: "bulk",
                  ids: [task.id],
                  fields: { priority },
                })
            }}
          >
            {priorities.map((priority) => (
              <option key={priority} value={priority}>
                {t(priority)}
              </option>
            ))}
          </Select>
        </label>
      </div>
      <ScheduleForm task={task} withStart />
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
        {facts.map(([label, value]) => (
          <div key={label} className="space-y-1">
            <dt className="text-xs text-muted-foreground">{t(label ?? "")}</dt>
            <dd className="font-medium wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      <DoneSpark disabled={task.done}>
        <Button
          className="w-full"
          variant={task.done ? "outline" : "default"}
          disabled={pending}
          onClick={() => {
            if (task.done) return commit({ type: "toggle", id: task.id })
            // Closes at once, so the card is seen moving to Done.
            flyCard(task.id, 250)
            open(null)
            void save({ type: "move", id: task.id, stage: "Done" })
          }}
        >
          {task.done ? t("Reopen task") : t("Mark complete")}
        </Button>
      </DoneSpark>
      {error && <FormError id="properties-error">{error}</FormError>}
    </section>
  )
}
