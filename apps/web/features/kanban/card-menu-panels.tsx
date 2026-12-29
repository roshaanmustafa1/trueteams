import { Check } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  assigneesOf,
  priorities,
  type Member,
  type Priority,
  type Stage,
  type Task,
} from "../dashboard/model"
import { Avatar } from "@/components/ui/avatar"

const row =
  "flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-start text-sm hover:bg-muted focus-visible:outline-ring"

export function MembersPanel({
  task,
  members,
  pending,
  query,
  onQuery,
  onToggle,
}: {
  task: Task
  members: Member[]
  pending: boolean
  /** Kept by the menu, so leaving and coming back keeps the search. */
  query: string
  onQuery: (query: string) => void
  onToggle: (id: string) => void
}) {
  const { t } = useTranslation()
  const assigned = assigneesOf(task)
  return (
    <>
      <Input
        autoFocus
        aria-label={t("Search members")}
        placeholder={t("Search members")}
        value={query}
        onChange={(event) => onQuery(event.target.value)}
      />
      <ul className="max-h-56 overflow-y-auto">
        {members
          .filter((m) => m.name.toLowerCase().includes(query.toLowerCase()))
          .map((member) => (
            <li key={member.id}>
              <button
                type="button"
                className={row}
                aria-pressed={assigned.includes(member.id)}
                disabled={pending}
                onClick={() => onToggle(member.id)}
              >
                <Avatar member={member} className="size-6 text-[0.625rem]" />
                <span className="min-w-0 flex-1 truncate">{member.name}</span>
                {assigned.includes(member.id) && (
                  <Check className="size-4 text-primary" aria-hidden />
                )}
              </button>
            </li>
          ))}
      </ul>
    </>
  )
}

export function DatesPanel({
  task,
  pending,
  onSave,
}: {
  task: Task
  pending: boolean
  onSave: (start: string, due: string) => void
}) {
  const { t } = useTranslation()
  return (
    <form
      className="grid gap-2 text-xs font-semibold text-muted-foreground"
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        onSave(String(form.get("start")), String(form.get("due")))
      }}
    >
      <label className="grid gap-1">
        {t("Start date")}
        <Input
          type="date"
          name="start"
          required
          autoFocus
          defaultValue={task.start}
          className="font-normal text-card-foreground"
        />
      </label>
      <label className="grid gap-1">
        {t("Due date")}
        <Input
          type="date"
          name="due"
          required
          defaultValue={task.due}
          className="font-normal text-card-foreground"
        />
      </label>
      <Button type="submit" size="sm" disabled={pending}>
        {t("Save dates")}
      </Button>
    </form>
  )
}

export function PriorityPanel({
  task,
  onChoose,
}: {
  task: Task
  onChoose: (priority: Priority) => void
}) {
  const { t } = useTranslation()
  return priorities.map((priority) => (
    <button
      key={priority}
      type="button"
      className={row}
      autoFocus={priority === task.priority}
      aria-pressed={priority === task.priority}
      onClick={() => onChoose(priority)}
    >
      <span className="flex-1">{t(priority)}</span>
      {priority === task.priority && (
        <Check className="size-4 text-primary" aria-hidden />
      )}
    </button>
  ))
}

export function MovePanel({
  task,
  stages,
  onMove,
}: {
  task: Task
  stages: Stage[]
  onMove: (stage: Stage) => void
}) {
  const { t } = useTranslation()
  return (
    <div className="max-h-64 overflow-y-auto">
      {stages.map((stage) => (
        <button
          key={stage}
          type="button"
          className={row}
          disabled={stage === task.stage}
          onClick={() => onMove(stage)}
        >
          <span className="min-w-0 flex-1 truncate">{t(stage)}</span>
          {stage === task.stage && (
            <Check className="size-4 text-primary" aria-hidden />
          )}
        </button>
      ))}
    </div>
  )
}
