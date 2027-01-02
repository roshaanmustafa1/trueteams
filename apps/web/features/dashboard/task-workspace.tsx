import { CountBadge } from "@/components/ui/badge"
import { useState } from "react"
import { ListFilterIcon } from "@/components/icons/hover-icons"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "./context"
import { activeFilters, defaults } from "../kanban/filters"
// The landing view, so it is not split off: that flashed a loading line.
import { KanbanBoard } from "../kanban/kanban-board"
import {
  AddProjectMember,
  InvitePeople,
  ProjectMembers,
} from "./layout/project-summary"
import { TaskTabs } from "./task-tabs"
import { useTranslation } from "react-i18next"
import { pageMutedText } from "./layout/background"
import { cn } from "@/lib/utils"

/** Section tabs plus the board of its tasks. */
export function TaskWorkspace() {
  const { t } = useTranslation()
  const { data, view, cards } = useWorkspace()
  const [filtering, setFiltering] = useState(false)
  const [filters, setFilters] = useState({ ...defaults, ...cards })
  // Cards asked for while the board is already on screen.
  const [applied, setApplied] = useState(cards)
  if (cards !== applied) {
    setApplied(cards)
    if (cards) setFilters({ ...defaults, ...cards })
  }
  const count = activeFilters(filters)
  const project =
    typeof view === "object"
      ? data.projects.find((p) => p.id === view.project)
      : undefined
  return (
    <>
      {project?.archived && (
        <p className={cn("text-sm text-muted-foreground", pageMutedText)}>
          {t("Archived project. ")}
        </p>
      )}
      {/* Not faded in, so the tabs do not blink when switching. */}
      <div className="flex animate-none! flex-wrap items-center justify-between gap-3">
        <TaskTabs />
        <div className="flex flex-wrap items-center gap-2">
          <InvitePeople />
          <AddProjectMember />
          <ProjectMembers
            selected={filters.owner}
            onSelect={(owner) => setFilters({ ...filters, owner })}
          />
          <Button
            variant="outline"
            size="sm"
            aria-pressed={filtering}
            className="aria-pressed:bg-secondary aria-pressed:text-secondary-foreground"
            onClick={() => setFiltering(!filtering)}
          >
            <ListFilterIcon className="size-3.5" />
            {t("Filter")}
            {count > 0 && <CountBadge>{count}</CountBadge>}
          </Button>
        </div>
      </div>
      <KanbanBoard
        project={project?.id}
        archived={project?.archived}
        filtering={filtering}
        filters={filters}
        onFilters={setFilters}
      />
    </>
  )
}
