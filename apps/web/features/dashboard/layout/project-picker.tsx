import { Menu } from "@base-ui/react/menu"
import {
  ChevronDownIcon,
  FolderIcon,
  LayersIcon,
  MessageSquareIcon,
  PlusIcon,
  Settings2Icon,
} from "@/components/icons/hover-icons"
import { useState } from "react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { tabOf, useWorkspace } from "../context"
import { ProjectForm } from "../../projects/project-form"
import { ProjectMark } from "../../projects/project-mark"
import type { Project } from "../model"
import { useShell } from "./shell"
import { useTranslation } from "react-i18next"

const trigger =
  "flex h-9 min-w-0 max-w-56 cursor-pointer items-center gap-2 rounded-full border border-transparent bg-card ps-1.5 pe-3 text-xs font-medium shadow-soft transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring data-popup-open:bg-muted"

/** The mark of one project, or of the list when none is open. */
function Tile({
  project,
  small = false,
}: {
  project?: Pick<Project, "accent" | "image"> | undefined
  small?: boolean
}) {
  const size = cn("rounded-full", small ? "size-6" : "size-7")
  const icon = small ? "size-3" : "size-3.5"
  if (project)
    return (
      <ProjectMark project={project} className={size}>
        <FolderIcon className={icon} />
      </ProjectMark>
    )
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center bg-button text-button-foreground",
        size
      )}
    >
      <LayersIcon className={icon} aria-hidden />
    </span>
  )
}

/** A menu row: mark, name, and how much is still open there. */
function Row({
  project,
  name,
  open,
}: {
  project: Project
  name: string
  open: number
}) {
  const { t: tr } = useTranslation()
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2.5">
      <Tile project={project} />
      <span className="min-w-0">
        <span className="block truncate font-medium">{name}</span>
        <span className="block text-xs text-muted-foreground">
          {tr("openTaskCount", { count: open })}
        </span>
      </span>
    </span>
  )
}

/** Its own component, so only an open menu follows every change to a card. */
function ProjectMenu({ add }: { add: () => void }) {
  const { t: tr } = useTranslation()
  const { data, view, navigate, openChat } = useWorkspace()
  const { manager, project: shown } = useShell()
  const projects = data.projects.filter((p) => !p.archived)
  // None is marked on pages outside a project, so any of them can be pressed.
  const current = typeof view === "object" ? view.project : ""
  const openIn = (id: string) =>
    data.tasks.filter((t) => !t.done && t.project === id).length
  return (
    <div className="w-64">
      <div className="flex items-center justify-between ps-3 pe-1">
        <p className="text-[0.6875rem] font-semibold tracking-wider text-muted-foreground uppercase">
          {tr("Projects")}
        </p>
        {manager && (
          <Menu.Item
            aria-label={tr("New project")}
            title={tr("New project")}
            className="grid size-7 cursor-pointer place-items-center rounded-full bg-button text-button-foreground outline-none data-highlighted:ring-2 data-highlighted:ring-ring data-highlighted:ring-offset-2 data-highlighted:ring-offset-popover"
            onClick={add}
          >
            <PlusIcon className="size-4" />
          </Menu.Item>
        )}
      </div>
      <DropdownMenuRadioGroup
        aria-label={tr("Project")}
        value={current}
        onValueChange={(id: string) =>
          // Stays on the same tab, now for the chosen project.
          navigate({ project: id, tab: tabOf(view) })
        }
      >
        {projects.map((project) => (
          <DropdownMenuRadioItem key={project.id} value={project.id}>
            <Row
              project={project}
              name={project.name}
              open={openIn(project.id)}
            />
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
      <div aria-hidden className="mx-2 my-1.5 h-px bg-border" />
      {shown && (
        <DropdownMenuItem onClick={() => openChat({ project: shown.id })}>
          <span className="flex items-center gap-2.5">
            <MessageSquareIcon className="size-4" />
            {tr("Team chat")}
          </span>
        </DropdownMenuItem>
      )}
      <DropdownMenuItem onClick={() => navigate("Projects")}>
        <span className="flex items-center gap-2.5">
          <Settings2Icon className="size-4" />
          {tr("Manage projects")}
        </span>
      </DropdownMenuItem>
    </div>
  )
}

/** Names the open project, or the last one, and chooses another. */
export function ProjectPicker() {
  const { t: tr } = useTranslation()
  const { project, projects, solo, manager, navigate } = useShell()
  const [adding, setAdding] = useState(false)

  // Whoever can create projects needs the menu even with one or none.
  if (!projects && !manager) return null
  if (project && solo && !manager)
    return (
      <button
        type="button"
        title={project.name}
        className={trigger}
        onClick={() => navigate({ project: project.id })}
      >
        <Tile project={project} small />
        <span className="truncate">{project.name}</span>
      </button>
    )

  const label = project?.name ?? tr("Projects")
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={tr("Project: {{name}}", { name: label })}
          title={label}
          className={trigger}
        >
          <Tile project={project} small />
          <span className="truncate">{label}</span>
          <ChevronDownIcon className="size-3.5 shrink-0 opacity-60" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <ProjectMenu add={() => setAdding(true)} />
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent
          title={tr("New project")}
          description={tr("Give it a name and choose who works on it.")}
        >
          <ProjectForm close={() => setAdding(false)} />
        </DialogContent>
      </Dialog>
    </>
  )
}
