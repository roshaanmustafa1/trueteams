import { MessageSquareIcon } from "@/components/icons/hover-icons"
import { useTranslation } from "react-i18next"
import { Avatar } from "@/components/ui/avatar"
import { buttonVariants } from "@/components/ui/button"
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Tooltip } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { usePanel, useWorkspace } from "./context"
import { hasStatus, statuses } from "../kanban/filters"
import { assigneesOf, type Member } from "./model"
import { roleName } from "./modules"
import { PersonHeader } from "./person-header"

/** A person's picture. Pressing it shows who they are and offers a chat. */
export function MemberButton({
  member,
  className,
}: {
  member: Member
  /** Sizes the picture. */
  className?: string
}) {
  return (
    <Popover>
      <Tooltip content={member.name}>
        <PopoverTrigger
          aria-label={member.name}
          className="shrink-0 cursor-pointer rounded-full focus-visible:outline-ring"
        >
          <Avatar member={member} {...(className && { className })} />
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent
        // React passes these on to a card around the picture, which would
        // start dragging or open its menu.
        onPointerDown={(event) => event.stopPropagation()}
        onContextMenu={(event) => event.stopPropagation()}
      >
        <Details member={member} />
      </PopoverContent>
    </Popover>
  )
}

function Details({ member }: { member: Member }) {
  const { t } = useTranslation()
  const { data, open, openChat, showCards, board } = useWorkspace()
  const panel = usePanel()
  // The board shows one project, so the counts are of the cards seen there.
  const project = data.projects.find((p) => p.id === board)
  const tasks = data.tasks.filter(
    (task) => task.project === board && assigneesOf(task).includes(member.id)
  )
  const counts = statuses.map(
    (status) =>
      [status, tasks.filter((task) => hasStatus(task, status)).length] as const
  )
  const self = member.id === data.viewer.id
  return (
    <>
      <PersonHeader
        member={member}
        badge={t(roleName(member.role)) + (self ? " · " + t("You") : "")}
      />
      {/* Each count opens the board with just those cards. */}
      {project && (
        <p className="truncate border-t px-5 pt-2.5 text-center text-xs text-muted-foreground">
          {project.name}
        </p>
      )}
      <div className="grid grid-cols-3 gap-1 p-2">
        {counts.map(([status, count]) => (
          <PopoverClose
            key={status}
            aria-label={t(status) + ": " + count}
            onClick={() => showCards({ owner: member.id, status })}
            className="cursor-pointer rounded-option py-1.5 text-center hover:bg-muted focus-visible:outline-ring"
          >
            <span
              className={cn(
                "block text-lg font-semibold tabular-nums",
                status === "Overdue" && count > 0 && "text-destructive"
              )}
            >
              {count}
            </span>
            <span className="block text-xs text-muted-foreground">
              {t(status)}
            </span>
          </PopoverClose>
        ))}
      </div>
      {!self && (
        <div className="border-t p-3">
          <PopoverClose
            className={cn(buttonVariants(), "w-full")}
            onClick={() => {
              // An open task covers the chat, so it makes way.
              if (panel) open(null)
              openChat({ member: member.id })
            }}
          >
            <MessageSquareIcon />
            <span className="truncate">
              {t("Message {{name}}", { name: member.name })}
            </span>
          </PopoverClose>
        </div>
      )}
    </>
  )
}
