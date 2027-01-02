import { currentLocale, translate } from "@/lib/i18n"
import { Folder, Users } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Dashboard, Member, Project } from "../dashboard/model"
import { roleName } from "../dashboard/modules"
import { Avatar } from "@/components/ui/avatar"
import { ProjectMark } from "../projects/project-mark"
import type { Chat } from "./data"
import { PresenceDot, type Presence } from "./status"

export function dayLabel(time: number) {
  const day = new Date(time).toDateString()
  if (day === new Date().toDateString()) return translate("Today")
  if (day === new Date(Date.now() - 86_400_000).toDateString())
    return translate("Yesterday")
  return new Date(time).toLocaleDateString(currentLocale(), {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}
export const clock = (time: number) =>
  new Date(time).toLocaleTimeString(currentLocale(), {
    hour: "numeric",
    minute: "2-digit",
  })
export const listTime = (time: number) =>
  dayLabel(time) === translate("Today") ? clock(time) : dayLabel(time)

export const chatKey = (chat: Chat) =>
  !chat ? "team" : "member" in chat ? chat.member : chat.project

/** Who a conversation is with, ready to show. */
export type Contact = {
  chat: Chat
  name: string
  detail: string
  member?: Member
  project?: Project
}

/** Everyone the viewer can write to: people, then the team and its projects. */
export function contacts(
  data: Pick<Dashboard, "members" | "viewer" | "projects">
) {
  const people: Contact[] = data.members
    .filter((m) => m.id !== data.viewer.id)
    .map((member) => ({
      chat: { member: member.id },
      name: member.name,
      detail: translate(roleName(member.role)),
      member,
    }))
  const teams: Contact[] = [
    {
      chat: null,
      name: translate("Team chat"),
      detail: translate("Everyone in the workspace"),
    },
    ...data.projects
      .filter((p) => !p.archived)
      .map((project) => ({
        chat: { project: project.id },
        name: project.name,
        detail: translate("Project team"),
        project,
      })),
  ]
  return { people, teams }
}

export function ContactAvatar({
  contact,
  className = "size-12",
  presence,
}: {
  contact: Contact
  className?: string
  presence?: Presence | undefined
}) {
  if (contact.member)
    return (
      <span className="relative shrink-0">
        <Avatar member={contact.member} className={className} />
        <PresenceDot online={presence?.online ?? false} />
      </span>
    )
  if (contact.project)
    return (
      <ProjectMark
        project={contact.project}
        className={cn("rounded-full", className)}
      >
        <Folder className="size-2/5" />
      </ProjectMark>
    )
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-primary text-white",
        className
      )}
    >
      <Users className="size-2/5" aria-hidden />
    </span>
  )
}
