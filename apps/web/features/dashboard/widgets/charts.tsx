import { useTranslation } from "react-i18next"
import { Card } from "@/components/ui/card"
import { Tooltip } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../context"
import { formatDay } from "../dates"
import { localDay, stages } from "../model"
import { axisTop, duePerDay, finishedPerDay, type DayCount } from "./chart-data"
import { glass } from "./glass"

const span = 14
const shortDay = (day: string) =>
  formatDay(day, { month: "short", day: "numeric" })

/** A number for each day, as a line or as columns. One colour: one series. */
function DayChart({
  title,
  note,
  days,
  line = false,
}: {
  title: string
  note: string
  days: DayCount[]
  line?: boolean
}) {
  const { t } = useTranslation()
  const top = axisTop(days)
  const total = days.reduce((sum, d) => sum + d.count, 0)
  const points = days.map((d, i) => i + 0.5 + " " + (top - d.count)).join("L")
  const ends = [days[0], days[Math.floor(days.length / 2)], days.at(-1)]
  return (
    <Card
      title={title}
      className={glass}
      action={<span className="text-xs text-muted-foreground">{t(note)}</span>}
    >
      <p className="text-2xl leading-7 font-semibold tracking-tight tabular-nums">
        {total}{" "}
        <span className="text-xs font-normal tracking-normal text-muted-foreground">
          {t("tasks")}
        </span>
      </p>
      <div aria-hidden className="mt-3 pb-2 text-[0.6875rem] leading-4">
        <div className="relative ms-6 h-28">
          {[top, top / 2, 0].map((value) => (
            <div
              key={value}
              className="absolute inset-x-0 border-t border-border"
              style={{ bottom: (value / top) * 100 + "%" }}
            >
              <span className="absolute -start-6 -top-2 text-muted-foreground tabular-nums">
                {value}
              </span>
            </div>
          ))}
          {line && (
            <svg
              viewBox={`0 0 ${days.length} ${top}`}
              preserveAspectRatio="none"
              className="absolute inset-0 size-full overflow-visible text-primary rtl:-scale-x-100"
            >
              <path
                d={`M0.5 ${top}L${points}L${days.length - 0.5} ${top}Z`}
                fill="currentColor"
                fillOpacity="0.12"
              />
              <path
                d={"M" + points}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          )}
          <div className="absolute inset-0 flex">
            {days.map(({ day, count }) => {
              const height = (count / top) * 100 + "%"
              return (
                // The whole column answers to the pointer, not just the mark.
                <Tooltip key={day} content={shortDay(day) + ": " + count}>
                  <span className="group relative flex h-full flex-1 items-end justify-center">
                    {line ? (
                      <>
                        <span className="absolute inset-y-0 w-px bg-primary/40 opacity-0 group-hover:opacity-100" />
                        <span
                          className="absolute size-2 translate-y-1/2 rounded-full bg-primary opacity-0 ring-2 ring-card group-hover:opacity-100"
                          style={{ bottom: height }}
                        />
                      </>
                    ) : (
                      <span
                        className="w-3/5 max-w-6 rounded-t-xs bg-primary group-hover:opacity-75"
                        style={{ height }}
                      />
                    )}
                  </span>
                </Tooltip>
              )
            })}
          </div>
        </div>
        <div className="ms-6 mt-1.5 flex justify-between text-muted-foreground">
          {ends.map(
            (end) => end && <span key={end.day}>{shortDay(end.day)}</span>
          )}
        </div>
      </div>
      <table className="sr-only">
        <caption>{t(title)}</caption>
        <tbody>
          {days.map(({ day, count }) => (
            <tr key={day}>
              <th scope="row">{shortDay(day)}</th>
              <td>{count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}

/** The whole workspace: what got done, what is coming, and where work stands. */
export function Charts() {
  const { t } = useTranslation()
  const { data } = useWorkspace()
  const today = localDay()
  // As on the Projects cards: archived work is out of the picture.
  const active = new Set(
    data.projects.filter((p) => !p.archived).map((p) => p.id)
  )
  const tasks = data.tasks.filter((task) => active.has(task.project))
  const byStage: { name: string; count: number }[] = stages.map((name) => ({
    name,
    count: tasks.filter((task) => task.stage === name).length,
  }))
  // Projects can have lists of their own; together they are one row.
  const other =
    tasks.length - byStage.reduce((sum, { count }) => sum + count, 0)
  if (other > 0) byStage.push({ name: "Other lists", count: other })
  const most = Math.max(1, ...byStage.map(({ count }) => count))
  return (
    <section
      aria-label={t("Graphs")}
      className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      <DayChart
        line
        title="Completed tasks"
        note="Last 14 days"
        days={finishedPerDay(tasks, today, span)}
      />
      <DayChart
        title="Upcoming work"
        note="Next 14 days"
        days={duePerDay(tasks, today, span)}
      />
      <Card
        title="Tasks by status"
        className={cn(glass, "sm:col-span-2 xl:col-span-1")}
        action={
          <span className="text-xs text-muted-foreground">
            {tasks.length} {t("tasks")}
          </span>
        }
      >
        <ul className="space-y-3.5 pb-2">
          {byStage.map(({ name, count }) => (
            <li key={name} className="space-y-1.5 text-sm">
              <div className="flex justify-between gap-3">
                <span>{t(name)}</span>
                <span className="font-medium tabular-nums">{count}</span>
              </div>
              <div
                aria-hidden
                className="h-2 overflow-hidden rounded-full bg-border"
              >
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: (count / most) * 100 + "%" }}
                />
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  )
}
