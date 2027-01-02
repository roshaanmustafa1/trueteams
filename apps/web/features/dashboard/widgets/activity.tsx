import { currentLocale } from "@/lib/i18n"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "../context"
import { activityOf, notificationsFor } from "../notifications"
import { Avatar } from "@/components/ui/avatar"
import { Card } from "@/components/ui/card"
import { Empty } from "@/components/ui/empty"
import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"
import { glass } from "./glass"
import { row } from "./row"
export function ActivityList({
  compact = false,
  notifications = false,
}: {
  compact?: boolean
  notifications?: boolean
}) {
  const { t: tr } = useTranslation()
  const { data, open } = useWorkspace()
  const entries = notifications ? notificationsFor(data) : activityOf(data)
  if (!entries.length) return <Empty>{tr("No updates yet.")}</Empty>
  return entries.slice(0, compact ? 5 : undefined).map((a) => {
    const { by: member, on: task } = a
    return (
      <button
        key={a.id}
        onClick={() => open(task)}
        className={cn(
          "flex cursor-pointer items-center gap-3 text-start text-sm",
          compact
            ? cn(row, "w-[calc(100%+1.5rem)] py-2.5 focus-visible:outline-ring")
            : "w-full border-t py-3 hover:text-primary"
        )}
      >
        <Avatar member={member} />
        <span className="min-w-0 flex-1 wrap-anywhere">
          <strong className="font-medium">{member.name}</strong>{" "}
          <span className="text-muted-foreground">{tr(a.action)}</span>{" "}
          {task.title}
        </span>
        {notifications && !a.read && (
          <span className="size-2 rounded-full bg-success">
            <span className="sr-only">{tr("Unread")}</span>
          </span>
        )}
        <time
          className="shrink-0 text-xs text-muted-foreground"
          dateTime={new Date(a.time).toISOString()}
        >
          {new Date(a.time).toLocaleString(currentLocale(), {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
        </time>
      </button>
    )
  })
}
export function Activity({ compact = false }: { compact?: boolean }) {
  const { t: tr } = useTranslation()
  const { navigate } = useWorkspace()
  return (
    <Card
      title={tr("Recent activity")}
      className={compact ? glass : ""}
      action={
        compact && (
          <Button variant="link" size="xs" onClick={() => navigate("Activity")}>
            {tr("View all")}
          </Button>
        )
      }
    >
      <ActivityList compact={compact} />
    </Card>
  )
}
