import {
  Activity,
  Bell,
  Bug,
  CalendarClock,
  ChartColumn,
  FileText,
  FolderKanban,
  GanttChart,
  LayoutDashboard,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react"
import type { ReactNode } from "react"

// The sidebar's icons, standing still: a heading is not a control.
const icons: Record<string, LucideIcon> = {
  Reports: ChartColumn,
  Documents: FileText,
  QA: Bug,
  Activity,
  Team: Users,
  Projects: FolderKanban,
  Settings,
  Notifications: Bell,
  Deadlines: CalendarClock,
  Timeline: GanttChart,
}

/**
 * The name of the page with its icon, in a pill of its own, so it stands out
 * and stays readable on any background.
 */
export function PageHeading({
  page,
  note,
  children,
}: {
  page: string
  /** A line below the name. */
  note?: ReactNode
  children: ReactNode
}) {
  const Icon = icons[page] ?? LayoutDashboard
  return (
    <div className="flex max-w-full min-w-0 items-center gap-3 rounded-full bg-card p-1.5 pe-6 text-card-foreground shadow-soft">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-button text-button-foreground">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <h1 className="truncate text-xl leading-tight font-semibold tracking-tight">
          {children}
        </h1>
        {note && (
          <p className="text-xs leading-snug text-muted-foreground">{note}</p>
        )}
      </div>
    </div>
  )
}
