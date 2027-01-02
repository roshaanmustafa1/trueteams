import { panel } from "@/components/ui/panel"
import {
  ArrowUpRightIcon,
  GlobeIcon,
  SmartphoneIcon,
  MegaphoneIcon,
} from "@/components/icons/hover-icons"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../context"
import { ProjectMark } from "../../projects/project-mark"
import { useTranslation } from "react-i18next"

const icons = {
  success: GlobeIcon,
  info: SmartphoneIcon,
  warning: MegaphoneIcon,
}
export function Projects() {
  const { t: tr } = useTranslation()
  const { data, navigate } = useWorkspace()
  const active = data.projects.filter((p) => !p.archived)
  if (!active.length)
    return (
      <section className={cn(panel, "space-y-3 p-5 text-sm")}>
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
      className="stagger grid gap-4 md:grid-cols-3"
    >
      <h2 className="sr-only">{tr("Projects")}</h2>
      {active.map((project) => {
        const tasks = data.tasks.filter((t) => t.project === project.id)
        const done = tasks.filter((t) => t.done).length
        const percent = tasks.length
          ? Math.round((done / tasks.length) * 100)
          : 0
        const Icon = icons[project.accent]
        return (
          <button
            key={project.id}
            onClick={() => navigate({ project: project.id })}
            className={cn(
              panel,
              "group min-w-0 cursor-pointer space-y-4 p-5 text-start hover:shadow-raised motion-safe:transition-shadow"
            )}
          >
            <span className="flex items-center gap-3">
              <ProjectMark project={project} className="size-10 rounded-xl">
                <Icon className="size-5" />
              </ProjectMark>
              <span className="text-sm font-semibold">{project.name}</span>
              <ArrowUpRightIcon className="ms-auto size-4 shrink-0 text-muted-foreground group-hover:text-primary" />
            </span>
            <span className="block space-y-2">
              <span className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {done} {tr("of")} {tasks.length} {tr("tasks")}
                </span>
                <strong className="text-foreground">{percent}%</strong>
              </span>
              <svg
                aria-hidden
                width="100%"
                height="6"
                className={cn(
                  "rounded-full bg-border",
                  {
                    success: "text-success",
                    info: "text-info",
                    warning: "text-warning",
                  }[project.accent]
                )}
              >
                <line
                  x1="0"
                  x2={percent + "%"}
                  y1="3"
                  y2="3"
                  stroke="currentColor"
                  strokeWidth="6"
                />
              </svg>
            </span>
          </button>
        )
      })}
    </section>
  )
}
