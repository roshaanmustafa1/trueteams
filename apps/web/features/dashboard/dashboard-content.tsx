import { PlusIcon } from "@/components/icons/hover-icons"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { isProjectView, useWorkspace } from "./context"
import { Deadlines } from "./widgets/deadlines"
import { Activity } from "./widgets/activity"
import { ProjectsView } from "../projects/projects-view"
import { TaskWorkspace } from "./task-workspace"
import { SettingsView } from "../workspaces/settings-view"
import { Preferences } from "../workspaces/preferences"
import { Overview } from "./overview"
import dynamic from "next/dynamic"
import {
  CalendarSkeleton,
  ListSkeleton,
  ReportsSkeleton,
  TeamSkeleton,
  TimeSkeleton,
  TimelineSkeleton,
} from "./skeletons"
import { TaskTabs } from "./task-tabs"
import { useTranslation } from "react-i18next"
import { PageHeading } from "./page-heading"
const CalendarView = dynamic(
  () => import("../views/calendar-view").then((m) => m.CalendarView),
  { loading: () => <CalendarSkeleton /> }
)
const TimelineView = dynamic(
  () => import("../views/timeline-view").then((m) => m.TimelineView),
  { loading: () => <TimelineSkeleton /> }
)
const TeamView = dynamic(
  () => import("../views/team-view").then((m) => m.TeamView),
  { loading: () => <TeamSkeleton /> }
)
const NotificationsView = dynamic(
  () => import("../views/notifications-view").then((m) => m.NotificationsView),
  { loading: () => <ListSkeleton label="notifications" /> }
)
const DocumentsView = dynamic(
  () => import("../views/documents-view").then((m) => m.DocumentsView),
  { loading: () => <ListSkeleton label="documents" /> }
)
const TimeView = dynamic(
  () => import("../views/time-view").then((m) => m.TimeView),
  { loading: () => <TimeSkeleton /> }
)
const ReportsView = dynamic(
  () => import("../views/reports-view").then((m) => m.ReportsView),
  { loading: () => <ReportsSkeleton /> }
)
const QaView = dynamic(() => import("../views/qa-view").then((m) => m.QaView), {
  loading: () => <ListSkeleton label="QA" />,
})
const taskViews = [
  "Projects",
  "Settings",
  "Team",
  "Notifications",
  "Documents",
  "Time",
  "Reports",
  "QA",
]

// Each child fades in, including views that load after the page has changed.
const enter =
  "space-y-5 motion-safe:*:animate-in motion-safe:*:fade-in motion-safe:*:slide-in-from-bottom-1 motion-safe:*:duration-400 motion-safe:*:ease-out"

export function DashboardContent() {
  const { t: tr } = useTranslation()
  const { view, data, open } = useWorkspace()
  // The header names the project on every page; this names the page itself.
  const heading = typeof view === "object" && (
    <h1 className="sr-only">
      {data.projects.find((p) => p.id === view.project)?.name}
      {view.tab && " · " + tr(view.tab)}
    </h1>
  )
  // Shown under the same tabs as the board, so the page does not change.
  if (typeof view === "object" && view.tab) {
    const { project, tab } = view
    return (
      <div className="space-y-5">
        {heading}
        <TaskTabs />
        <div key={tab + project} className={enter}>
          {tab === "Documents" && <DocumentsView only={project} />}
          {tab === "Time" && <TimeView only={project} />}
          {tab === "Calendar" && <CalendarView only={project} />}
          {tab === "Deadlines" && <Deadlines only={project} />}
        </div>
      </div>
    )
  }
  if (typeof view === "object" || isProjectView(view))
    return (
      <div
        key={typeof view === "object" ? view.project : view}
        // The same 10px as between the header and the tabs.
        className={cn(enter, "space-y-2.5")}
      >
        {heading}
        <TaskWorkspace />
      </div>
    )
  if (view === "Overview") return <Overview className={enter} />
  const active = data.projects.some((p) => !p.archived)
  return (
    <div key={view} className={enter}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <PageHeading page={view}>{tr(view)}</PageHeading>
        <div className="flex gap-2">
          {!taskViews.includes(view) && (
            <Button disabled={!active} onClick={() => open("add")}>
              <PlusIcon />
              {tr("Add task")}
            </Button>
          )}
        </div>
      </div>
      {view === "Timeline" && <TimelineView />}
      {view === "Projects" && <ProjectsView />}
      {view === "Settings" && (
        <div className="stagger">
          <Preferences />
          <SettingsView />
        </div>
      )}
      {view === "Team" && <TeamView />}
      {view === "Notifications" && <NotificationsView />}
      {view === "Reports" && <ReportsView />}
      {view === "QA" && <QaView />}
      {view === "Activity" && <Activity />}
      {view === "Documents" && <DocumentsView />}
      {view === "Deadlines" && <Deadlines />}
    </div>
  )
}
