import { ArrowRight, Flag } from "lucide-react"
import { useEffect, useRef, type ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Badge } from "@/components/ui/badge"
import { useTimed } from "@/hooks/use-timed"
import { cn } from "@/lib/utils"
import {
  dueLabel,
  localDay,
  overdueFor,
  type Priority,
} from "../dashboard/model"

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

// One round of four seconds. Each is shown for two, and has faded out before the
// other fades in, so the two are never seen through each other.
const dateTurn: Keyframe[] = [
  { opacity: 0, offset: 0 },
  { opacity: 1, offset: 0.08 },
  { opacity: 1, offset: 0.42 },
  { opacity: 0, offset: 0.5 },
  { opacity: 0, offset: 1 },
]
const badgeTurn: Keyframe[] = [
  { opacity: 0, offset: 0 },
  { opacity: 0, offset: 0.5 },
  { opacity: 1, offset: 0.58 },
  { opacity: 1, offset: 0.92 },
  { opacity: 0, offset: 1 },
]

function takeTurns(element: HTMLElement | null, turn: Keyframe[]) {
  const fade = element?.animate(
    turn.map((frame) => ({ ...frame, easing: "ease-in-out" })),
    { duration: 4000, iterations: Infinity }
  )
  // Counted from when the page opened, so that all cards change together.
  if (fade) fade.startTime = 0
  return fade
}

/**
 * In place of a date that was missed: the date, then by how much, and again.
 * Without motion they stand side by side.
 */
function MissedDate({
  label,
  by,
  children,
}: {
  label: "Overdue" | "Late"
  /** Such as "3h" or "2d". */
  by: string
  children: ReactNode
}) {
  const { t } = useTranslation()
  const date = useRef<HTMLSpanElement>(null)
  const badge = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const fades = [
      takeTurns(date.current, dateTurn),
      takeTurns(badge.current, badgeTurn),
    ]
    return () => fades.forEach((fade) => fade?.cancel())
  }, [])
  return (
    // Reaches into the pill's padding, so the badge ends close to its edge.
    <span className="-me-1.5 flex items-center gap-1 motion-safe:grid motion-safe:place-items-center motion-safe:*:[grid-area:1/1]">
      {/* Hidden unless it fades: the copy that flies to its list does not. */}
      <span ref={date} className="motion-safe:opacity-0">
        {children}
      </span>
      <span ref={badge} className="flex">
        <Badge tone="danger" className="px-1.5 py-0 text-[10px] leading-normal">
          {t(label)} {t("{{n}}" + by.replace(/\d+/, ""), { n: parseInt(by) })}
        </Badge>
      </span>
    </span>
  )
}

export function DatePill({
  start,
  due,
  done = false,
  lateBy = 0,
  onPick,
}: {
  start: string
  due: string
  done?: boolean
  /** How many days after the due date it was finished. */
  lateBy?: number
  /** Makes each date a button that changes it. */
  onPick?: (date: "start" | "due") => void
}) {
  const { t } = useTranslation()
  const today = localDay()
  // Also when the day ends while the board is open.
  const late = useTimed(() => (done ? "" : overdueFor(due)))
  const missed = lateBy > 0 ? lateBy + "d" : late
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
  const dueDate = (
    <span
      className={cn(
        "text-muted-foreground",
        late && "text-destructive",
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
        missed && !onPick ? (
          <MissedDate label={done ? "Late" : "Overdue"} by={missed}>
            {dueDate}
          </MissedDate>
        ) : (
          dueDate
        )
      )}
    </span>
  )
}
