import { useState } from "react"
import { useTranslation } from "react-i18next"
import { PlusIcon } from "@/components/icons/hover-icons"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "./context"
import { assigneesOf, localDay } from "./model"
import { PageHeading } from "./page-heading"
import { Activity } from "./widgets/activity"
import { Charts } from "./widgets/charts"
import { Deadlines } from "./widgets/deadlines"
import { Projects } from "./widgets/projects"
import { Summary } from "./widgets/summary"
import type { TaskFilter } from "./widgets/task-filter"
import { TaskList } from "./widgets/task-list"
import { Team } from "./widgets/team"

/** The viewer's day: their numbers, the projects, then what to do next. */
export function Overview({ className }: { className: string }) {
  const { t: tr } = useTranslation()
  const { data, startCard } = useWorkspace()
  const [filter, setFilter] = useState<TaskFilter>("Open")
  const mine = data.tasks.filter((t) => assigneesOf(t).includes(data.viewer.id))
  const due = mine.filter((t) => !t.done && t.due === localDay()).length
  const active = data.projects.filter((p) => !p.archived)
  const hour = new Date().getHours()
  const greeting = tr(
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"
  )
  return (
    <div className={className}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeading
          page="Overview"
          note={
            <>
              {tr("dueToday", { count: due })}{" "}
              {tr("projectCount", { count: active.length })}.
            </>
          }
        >
          {greeting + ", " + data.viewer.name.split(" ")[0]}
        </PageHeading>
        <Button disabled={!active.length} onClick={startCard}>
          <PlusIcon />
          {tr("Add task")}
        </Button>
      </div>
      <Summary tasks={mine} filter={filter} onFilter={setFilter} />
      <Charts />
      <Projects />
      <div className="stagger grid items-start gap-5 md:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
        <div className="min-w-0 space-y-5 md:col-span-2 lg:col-span-1 xl:col-span-2">
          <TaskList tasks={mine} filter={filter} onFilter={setFilter} />
          <Activity compact />
        </div>
        <div className="min-w-0 space-y-5">
          <Deadlines compact />
          <Team />
        </div>
      </div>
    </div>
  )
}
