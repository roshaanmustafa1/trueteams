import {
  CalendarClock,
  CalendarDays,
  CircleCheck,
  TriangleAlert,
} from "lucide-react"
import { useTranslation } from "react-i18next"
import { panel } from "@/components/ui/panel"
import { cn } from "@/lib/utils"
import type { Task } from "../model"
import { glass } from "./glass"
import { matches, type TaskFilter } from "./task-filter"

// A tile at zero is grey, so colour always means there is something to see.
const tiles = [
  {
    filter: "Overdue",
    Icon: TriangleAlert,
    tone: "bg-solid-danger text-white",
  },
  {
    filter: "Due today",
    Icon: CalendarClock,
    tone: "bg-solid-warning text-white",
  },
  {
    filter: "Next 7 days",
    Icon: CalendarDays,
    tone: "bg-button text-button-foreground",
  },
  {
    filter: "Done",
    Icon: CircleCheck,
    tone: "bg-solid-success text-white",
  },
] as const

/** The viewer's tasks in four numbers. Each one filters "My tasks" below. */
export function Summary({
  tasks,
  filter,
  onFilter,
}: {
  tasks: Task[]
  filter: TaskFilter
  onFilter: (filter: TaskFilter) => void
}) {
  const { t } = useTranslation()
  return (
    <section
      aria-label={t("My tasks")}
      className="stagger grid grid-cols-2 gap-4 lg:grid-cols-4"
    >
      {tiles.map(({ filter: own, Icon, tone }) => {
        const count = tasks.filter((task) => matches(task, own)).length
        const pressed = filter === own
        const box = cn(
          panel,
          glass,
          "flex min-w-0 items-center gap-3 p-4 text-start text-card-foreground"
        )
        const content = (
          <>
            <span
              className={cn(
                "grid size-10 shrink-0 place-items-center rounded-full",
                count ? tone : "bg-muted text-muted-foreground"
              )}
            >
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block text-2xl leading-7 font-semibold tracking-tight tabular-nums">
                {count}
                {own === "Done" && tasks.length > 0 && (
                  <span className="text-sm font-normal tracking-normal text-muted-foreground">
                    {" / "}
                    {tasks.length}
                  </span>
                )}
              </span>
              <span className="block text-xs text-muted-foreground">
                {t(own === "Done" ? "Completed" : own)}
              </span>
            </span>
          </>
        )
        return (
          <button
            key={own}
            type="button"
            aria-pressed={pressed}
            // Pressing it again goes back to all open tasks.
            onClick={() => onFilter(pressed ? "Open" : own)}
            className={cn(
              box,
              "cursor-pointer hover:shadow-raised focus-visible:outline-ring motion-safe:transition-shadow",
              pressed && "border-primary dark:border-primary"
            )}
          >
            {content}
          </button>
        )
      })}
    </section>
  )
}
