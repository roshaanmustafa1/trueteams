import { panel } from "@/components/ui/panel"
import {
  ArrowUpRightIcon,
  GlobeIcon,
  SmartphoneIcon,
  MegaphoneIcon,
} from "@/components/icons/hover-icons"
import { Button } from "@/components/ui/button"
import { Avatar } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../context"
import { localDay, projectMembers } from "../model"
import { ProjectMark } from "../../projects/project-mark"
import { useTranslation } from "react-i18next"
import { Badge } from "@/components/ui/badge"
import { glass } from "./glass"

const icons = {
  success: GlobeIcon,
  info: SmartphoneIcon,
  warning: MegaphoneIcon,
}
const tints = {
  success: "text-success",
  info: "text-info",
  warning: "text-warning",
}
// Two rows on a wide window; the Projects page has the rest.
const shown = 6

/** How much is done, as a ring around the number. */
function Ring({ percent, className }: { percent: number; className: string }) {
  return (
    <span className="relative grid size-14 shrink-0 place-items-center">
      <svg
        aria-hidden
        viewBox="0 0 56 56"
        className={cn("absolute inset-0 -rotate-90", className)}
      >
        <circle
          cx="28"
          cy="28"
          r="25"
          fill="none"
          strokeWidth="5"
          className="stroke-border"
        />
        {percent > 0 && (
          <circle
            cx="28"
            cy="28"
            r="25"
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray={percent + " 100"}
          />
        )}
      </svg>
      <strong className="text-xs font-semibold tabular-nums">{percent}%</strong>
    </span>
  )
}

export function Projects() {
  const { t: tr } = useTranslation()
  const { data, navigate } = useWorkspace()
  const active = data.projects.filter((p) => !p.archived)
  const today = localDay()
  if (!active.length)
    return (
      <section className={cn(panel, glass, "space-y-3 p-5 text-sm")}>
        <h2 className="font-semibold">{tr("No projects yet")}</h2>
        <p className="text-muted-foreground">
          {tr("Create a project to start planning tasks.")}
        </p>
        <Button onClick={() => navigate("Projects")}>
          {tr("Create a project")}
        </Button>
      </section>
    )
  return (
    <section
      aria-label={tr("Projects")}
      className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
    >
      <h2 className="sr-only">{tr("Projects")}</h2>
      {active.slice(0, shown).map((project) => {
        const tasks = data.tasks.filter((t) => t.project === project.id)
        const done = tasks.filter((t) => t.done).length
        const percent = tasks.length
          ? Math.round((done / tasks.length) * 100)
          : 0
        const late = tasks.filter((t) => !t.done && t.due < today).length
        const members = projectMembers(data, project.id)
        const Icon = icons[project.accent]
        return (
          <button
            key={project.id}
            onClick={() => navigate({ project: project.id })}
            className={cn(
              panel,
              glass,
              "group min-w-0 cursor-pointer space-y-4 p-5 text-start hover:shadow-raised focus-visible:outline-ring motion-safe:transition-shadow"
            )}
          >
            <span className="flex items-center gap-3">
              <ProjectMark project={project} className="size-10 rounded-full">
                <Icon className="size-5" />
              </ProjectMark>
              <span className="min-w-0 flex-1 truncate font-semibold">
                {project.name}
              </span>
              <ArrowUpRightIcon className="size-4 shrink-0 text-muted-foreground group-hover:text-primary" />
            </span>
            <span className="flex items-center gap-4">
              <Ring percent={percent} className={tints[project.accent]} />
              <span className="min-w-0 flex-1 space-y-0.5 text-xs text-muted-foreground">
                <span className="block">
                  {tr("{{done}} of {{total}}", { done, total: tasks.length })}{" "}
                  {tr("tasks")}
                </span>
                {late > 0 && (
                  <Badge tone="danger" className="block">
                    {late} {tr("overdue")}
                  </Badge>
                )}
              </span>
              <span className="flex shrink-0">
                {members.slice(0, 3).map((member, index) => (
                  <Avatar
                    key={member.id}
                    member={member}
                    className={cn(
                      "size-7 text-[0.625rem] ring-2 ring-card",
                      index > 0 && "-ms-2"
                    )}
                  />
                ))}
                {members.length > 3 && (
                  <span className="-ms-2 grid size-7 place-items-center rounded-full bg-secondary text-[0.625rem] font-medium ring-2 ring-card">
                    +{members.length - 3}
                  </span>
                )}
              </span>
            </span>
          </button>
        )
      })}
      {active.length > shown && (
        <Button
          variant="outline"
          className="col-span-full justify-self-center"
          onClick={() => navigate("Projects")}
        >
          {tr("View all")} ({active.length})
        </Button>
      )}
    </section>
  )
}
