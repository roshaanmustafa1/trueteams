import { currentLocale } from "@/lib/i18n"
import { Building2, Mail } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { UserPlusIcon } from "@/components/icons/hover-icons"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useWorkspace } from "../context"
import { useShell } from "./shell"
import { projectMembers } from "../model"
import { canManage, roleName } from "../modules"
import { cn } from "@/lib/utils"
import { Avatar } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { useTranslation } from "react-i18next"
import { pageMutedText, pageText } from "./background"

/** Name and progress of the open project, or the one that was open last. */
export function ProjectSummary() {
  const { t: tr } = useTranslation()
  const { project, workspace, percent } = useShell()
  const name = project?.name ?? workspace
  return (
    // Phones have no room beside the project picker, which names the project.
    <div className="flex min-w-0 flex-1 items-center gap-2.5 max-sm:sr-only">
      <span className="hidden size-9 shrink-0 place-items-center rounded-full bg-card text-primary shadow-soft sm:grid">
        <Building2 className="size-4.5" aria-hidden />
      </span>
      <div className="min-w-0 space-y-0.5">
        <div className="flex items-center gap-2">
          <p
            className={cn(
              "truncate text-sm leading-tight font-semibold tracking-tight",
              pageText
            )}
          >
            {name}
          </p>
          {/* Narrower windows need the room for the name. */}
          <Badge className="hidden shrink-0 bg-card text-card-foreground shadow-soft lg:block">
            {new Date().toLocaleDateString(currentLocale(), {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </Badge>
        </div>
        <div
          className={cn(
            "hidden items-center gap-2 text-[0.6875rem] leading-4 whitespace-nowrap text-muted-foreground sm:flex",
            pageMutedText
          )}
        >
          <div
            role="progressbar"
            aria-label={tr("{{name}} progress", { name })}
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-1 w-24 overflow-hidden rounded-full bg-border"
          >
            <div
              className="h-full bg-primary"
              style={{ width: percent + "%" }}
            />
          </div>
          {tr("{{percent}}% complete", { percent })}
        </div>
      </div>
    </div>
  )
}

/** Adds people of the workspace to the open project, for who may do that. */
export function AddProjectMember() {
  const { t: tr } = useTranslation()
  const { data, view, save, navigate } = useWorkspace()
  // One at a time: each save sends the project's whole list of people.
  const [pending, setPending] = useState(false)
  const project =
    typeof view === "object"
      ? data.projects.find((p) => p.id === view.project)
      : undefined
  if (!project || project.archived || !canManage(data.viewer.role)) return null
  const added = projectMembers(data, project.id)
  const others = data.members.filter((m) => !added.includes(m))
  async function add(id: string) {
    if (!project) return
    setPending(true)
    await save({
      type: "edit-project",
      id: project.id,
      fields: {
        name: project.name,
        description: project.description,
        accent: project.accent,
        members: [...(project.members ?? []), id],
      },
    })
    setPending(false)
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="outline" size="sm" loading={pending} />}
      >
        <UserPlusIcon className="size-3.5" />
        {tr("Add Team Member")}
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <p className="px-3 pt-1 pb-1.5 text-xs text-muted-foreground">
          {tr(
            others.length
              ? "Add to this project"
              : "Everyone is already on this project."
          )}
        </p>
        {others.map((member) => (
          <DropdownMenuItem key={member.id} onClick={() => void add(member.id)}>
            <span className="flex items-center gap-2.5">
              <Avatar member={member} className="size-7 text-[0.6875rem]" />
              {member.name}
            </span>
          </DropdownMenuItem>
        ))}
        <div aria-hidden className="mx-2 my-1.5 h-px bg-border" />
        <DropdownMenuItem onClick={() => navigate("Team")}>
          <span className="flex items-center gap-2.5">
            <UserPlusIcon className="size-4" />
            {tr("Invite people")}
          </span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Leads to the team page, where owners and admins invite by email. */
export function InvitePeople() {
  const { t: tr } = useTranslation()
  const { data, navigate } = useWorkspace()
  if (!canManage(data.viewer.role)) return null
  return (
    <Button variant="outline" size="sm" onClick={() => navigate("Team")}>
      <Mail className="size-3.5" aria-hidden />
      {tr("Invite People")}
    </Button>
  )
}

/**
 * The team as overlapping avatars: everyone, or the open project's people.
 * Pressing lists them by full name, and choosing one shows only their tasks.
 */
export function ProjectMembers({
  selected,
  onSelect,
}: {
  /** A member's id, or an empty string for the whole team. */
  selected: string
  onSelect: (id: string) => void
}) {
  const { t: tr } = useTranslation()
  const { data, view } = useWorkspace()
  const project =
    typeof view === "object"
      ? data.projects.find((p) => p.id === view.project)
      : undefined
  // Someone with a task in the project is on it, whether or not they were added.
  const members = project ? projectMembers(data, project.id) : data.members
  const shown = members.slice(0, 4)
  // Someone selected from the list takes the last place, so they are in view.
  const chosen = members.find((m) => m.id === selected)
  if (chosen && !shown.includes(chosen)) shown[shown.length - 1] = chosen
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={tr("Team members, {{count}}", { count: members.length })}
        className="flex shrink-0 cursor-pointer items-center rounded-full focus-visible:outline-ring"
      >
        {shown.map((member, index) => {
          // The selected avatar stands apart, so it covers no one's initials.
          const apart =
            member.id === selected || shown[index - 1]?.id === selected
          return (
            <span
              key={member.id}
              className={cn(
                "rounded-full ring-2",
                member.id === selected ? "ring-primary" : "ring-card",
                index > 0 && (apart ? "ms-1.5" : "-ms-2")
              )}
            >
              <Avatar member={member} className="size-7 text-[0.625rem]" />
            </span>
          )
        })}
        {!members.length && (
          <span className="grid size-7 place-items-center rounded-full border border-dashed border-input bg-card">
            <UserPlusIcon className="size-3.5" />
          </span>
        )}
        {members.length > shown.length && (
          <span className="-ms-2 grid size-7 place-items-center rounded-full border border-primary bg-card text-[0.625rem] font-medium">
            +{members.length - shown.length}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuRadioGroup
          aria-label={tr("Show tasks of")}
          value={selected}
          onValueChange={onSelect}
        >
          <DropdownMenuRadioItem value="">
            {tr("All members")}
          </DropdownMenuRadioItem>
          {members.map((member) => (
            <DropdownMenuRadioItem key={member.id} value={member.id}>
              <span className="flex items-center gap-2.5">
                <Avatar member={member} className="size-7 text-[0.6875rem]" />
                <span>
                  <span className="block font-medium whitespace-nowrap">
                    {member.name}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {tr(roleName(member.role))}
                  </span>
                </span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
