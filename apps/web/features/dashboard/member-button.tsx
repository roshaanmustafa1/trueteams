import { Popover } from "@base-ui/react/popover"
import { MessageSquare, X } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Avatar } from "@/components/ui/avatar"
import { buttonVariants } from "@/components/ui/button"
import { SideHint } from "@/components/ui/side-hint"
import { cn } from "@/lib/utils"
import { useWorkspace } from "./context"
import { hasStatus, statuses } from "../kanban/filters"
import { assigneesOf, type Member } from "./model"
import { roleName } from "./modules"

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
    <Popover.Root>
      <SideHint label={member.name} side="top">
        <Popover.Trigger
          aria-label={member.name}
          className="shrink-0 cursor-pointer rounded-full focus-visible:outline-ring"
        >
          <Avatar member={member} {...(className && { className })} />
        </Popover.Trigger>
      </SideHint>
      <Popover.Portal>
        <Popover.Positioner className="z-50" sideOffset={8}>
          <Popover.Popup
            // React passes these on to a card around the picture, which would
            // start dragging or open its menu.
            onPointerDown={(event) => event.stopPropagation()}
            onContextMenu={(event) => event.stopPropagation()}
            className="w-72 max-w-[calc(100vw-2rem)] origin-(--transform-origin) overflow-hidden rounded-3xl border bg-popover text-popover-foreground shadow-2xl outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-safe:transition-[opacity,scale] motion-safe:duration-250 motion-safe:ease-out"
          >
            <Details member={member} />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

function Details({ member }: { member: Member }) {
  const { t } = useTranslation()
  const { data, panel, open, openChat, showCards } = useWorkspace()
  const tasks = data.tasks.filter((task) =>
    assigneesOf(task).includes(member.id)
  )
  const counts = statuses.map(
    (status) =>
      [status, tasks.filter((task) => hasStatus(task, status)).length] as const
  )
  const self = member.id === data.viewer.id
  return (
    <>
      <div className="relative h-16 bg-linear-to-r from-primary/80 to-primary/30">
        <Popover.Close
          aria-label={t("Close dialog")}
          className="absolute end-3 top-3 grid size-7 cursor-pointer place-items-center rounded-full bg-card/90 hover:bg-card focus-visible:outline-ring"
        >
          <X className="size-4" aria-hidden />
        </Popover.Close>
      </div>
      <div className="flex flex-col items-center px-5 pb-4 text-center">
        <Avatar
          member={member}
          className="relative -mt-8 size-16 text-xl shadow-raised ring-4 ring-popover"
        />
        <Popover.Title className="mt-2 text-base font-semibold tracking-tight wrap-anywhere">
          {member.name}
        </Popover.Title>
        <span className="mt-1.5 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">
          {t(roleName(member.role))}
          {self && " · " + t("You")}
        </span>
      </div>
      {/* Each count opens the board with just those cards. */}
      <div className="grid grid-cols-3 gap-1 border-t p-2">
        {counts.map(([status, count]) => (
          <Popover.Close
            key={status}
            aria-label={t(status) + ": " + count}
            onClick={() => showCards({ owner: member.id, status })}
            className="cursor-pointer rounded-xl py-1.5 text-center hover:bg-muted focus-visible:outline-ring"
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
          </Popover.Close>
        ))}
      </div>
      {!self && (
        <div className="border-t p-3">
          <Popover.Close
            className={cn(buttonVariants(), "w-full")}
            onClick={() => {
              // An open task covers the chat, so it makes way.
              if (panel) open(null)
              openChat({ member: member.id })
            }}
          >
            <MessageSquare aria-hidden />
            <span className="truncate">
              {t("Message {{name}}", { name: member.name })}
            </span>
          </Popover.Close>
        </div>
      )}
    </>
  )
}
