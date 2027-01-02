import { currentLocale } from "@/lib/i18n"
import { useWorkspace } from "../context"
import { dueLabel, localDay } from "../model"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Empty } from "@/components/ui/empty"
import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"
import { glass } from "./glass"
import { row } from "./row"

export function Deadlines({
  compact = false,
  only,
}: {
  compact?: boolean
  /** Shows one project's tasks. */
  only?: string | undefined
}) {
  const { t: tr } = useTranslation()
  const { data, open, navigate } = useWorkspace()
  const today = localDay()
  const tasks = data.tasks
    .filter((t) => !t.done && (!only || t.project === only))
    .sort((a, b) => a.due.localeCompare(b.due))
  return (
    <Card
      className={compact ? glass : ""}
      title={compact ? tr("Upcoming deadlines") : tr("Deadlines")}
      action={
        compact && (
          <Button
            size="xs"
            variant="link"
            onClick={() => navigate("Deadlines")}
          >
            {tr("View all")}
          </Button>
        )
      }
    >
      {tasks.slice(0, compact ? 4 : undefined).map((t) => {
        const date = new Date(t.due + "T12:00:00")
        return (
          <button
            key={t.id}
            onClick={() => open(t)}
            className={cn(
              "flex cursor-pointer items-center gap-3 text-start text-sm",
              compact
                ? cn(
                    row,
                    "w-[calc(100%+1.5rem)] py-2 focus-visible:outline-ring"
                  )
                : "w-full border-t py-3 hover:text-primary"
            )}
          >
            <span
              className={cn(
                "grid w-11 shrink-0 place-items-center rounded-xl bg-muted py-1 font-semibold",
                compact && t.due < today && "bg-solid-danger text-white",
                compact && t.due === today && "bg-solid-warning text-white"
              )}
            >
              <span
                className={cn(
                  "text-xs font-normal uppercase",
                  compact && t.due <= today
                    ? "text-white"
                    : "text-muted-foreground"
                )}
              >
                {date.toLocaleDateString(currentLocale(), { month: "short" })}
              </span>
              {date.getDate()}
            </span>
            <span className="min-w-0 space-y-1">
              <span className="block truncate font-medium">{t.title}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {data.projects.find((p) => p.id === t.project)?.name} ·{" "}
                {t.due < today ? tr("Overdue") : dueLabel(t.due)}
              </span>
            </span>
          </button>
        )
      })}
      {!tasks.length && <Empty>{tr("No upcoming deadlines.")}</Empty>}
    </Card>
  )
}
