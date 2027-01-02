import { ArrowRight, Flag } from "lucide-react"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"
import { dueLabel, localDay, type Priority } from "../dashboard/model"

// Shared by the card and the new card editor, so a detail looks the same and
// sits in the same place while it is being chosen and once it is saved.

const priorityTone = {
  High: "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300",
  Medium:
    "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  Low: "bg-zinc-200 text-zinc-700 dark:bg-slate-500/20 dark:text-slate-300",
}

export function PriorityPill({ priority }: { priority: Priority }) {
  const { t } = useTranslation()
  return (
    <span
      className={cn(
        "flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold",
        priorityTone[priority]
      )}
    >
      <Flag className="size-3" aria-hidden />
      <span aria-hidden>{t(priority === "Medium" ? "Med" : priority)}</span>
      <span className="sr-only">
        {t(priority)} {t("priority")}
      </span>
    </span>
  )
}

export function DatePill({
  start,
  due,
  done = false,
  onPick,
}: {
  start: string
  due: string
  done?: boolean
  /** Makes each date a button that changes it. */
  onPick?: (date: "start" | "due") => void
}) {
  const { t } = useTranslation()
  const today = localDay()
  const part = (which: "start" | "due", content: ReactNode) =>
    onPick ? (
      <button
        type="button"
        className="cursor-pointer rounded-sm focus-visible:outline-ring"
        onClick={() => onPick(which)}
      >
        {content}
      </button>
    ) : (
      content
    )
  return (
    // The arrow says which is which; the words are in the tooltip and for
    // screen readers.
    <span
      className="flex items-center gap-1 rounded-full bg-foreground/7 px-2 py-0.5 whitespace-nowrap"
      title={
        t("Start") +
        " " +
        dueLabel(start) +
        " · " +
        t("Due") +
        " " +
        dueLabel(due)
      }
    >
      {part(
        "start",
        <span className="text-muted-foreground">
          <span className="sr-only">{t("Start")} </span>
          <time dateTime={start} className="font-medium text-foreground">
            {dueLabel(start)}
          </time>
        </span>
      )}
      <ArrowRight
        className="size-3 text-muted-foreground rtl:rotate-180"
        aria-hidden
      />
      {part(
        "due",
        <span
          className={cn(
            "text-muted-foreground",
            !done && due < today && "text-destructive",
            !done && due === today && "text-warning"
          )}
        >
          <span className="sr-only">{t("Due")} </span>
          <time
            dateTime={due}
            className={cn(
              "font-semibold",
              (done || due > today) && "text-foreground"
            )}
          >
            {dueLabel(due)}
          </time>
        </span>
      )}
    </span>
  )
}
