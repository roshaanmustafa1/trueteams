import { SegmentedControl } from "@/components/ui/segmented-control"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "../dashboard/context"
import { notificationsFor } from "../dashboard/notifications"
import { MemberButton } from "../dashboard/member-button"
import { Avatar } from "@/components/ui/avatar"
import { Card } from "@/components/ui/card"
import { Empty } from "@/components/ui/empty"
import { TaskTime } from "../tasks/task-discussion"
import { useTranslation } from "react-i18next"

export function NotificationsView() {
  const { t: tr } = useTranslation()
  const { data, save, open, navigate } = useWorkspace()
  const [unreadOnly, setUnreadOnly] = useState(false)
  const all = notificationsFor(data)
  const shown = unreadOnly ? all.filter((a) => !a.read) : all
  return (
    <Card
      title={tr("Notifications")}
      action={
        <div className="flex flex-wrap gap-2">
          <SegmentedControl
            options={[
              { value: false, label: tr("All") },
              { value: true, label: tr("Unread") },
            ]}
            value={unreadOnly}
            onChange={setUnreadOnly}
          />
          <Button
            variant="outline"
            size="sm"
            disabled={all.every((a) => a.read)}
            onClick={() => save({ type: "read" })}
          >
            {tr("Mark all as read")}
          </Button>
        </div>
      }
    >
      <ul className="stagger">
        {shown.map((entry) => {
          const { by: member, on: task } = entry
          const project = data.projects.find((p) => p.id === task.project)
          return (
            <li key={entry.id} className="flex gap-3 border-t py-3 text-sm">
              {member.left ? (
                <Avatar member={member} />
              ) : (
                <MemberButton member={member} />
              )}
              <div className="min-w-0 flex-1 space-y-1">
                <p className="wrap-anywhere">
                  {!entry.read && (
                    <span className="sr-only">{tr("Unread:")} </span>
                  )}
                  <strong className="font-medium">{member.name}</strong>{" "}
                  {tr(entry.action.replace(/ ·$/, ""))}{" "}
                  <button
                    className="cursor-pointer font-medium underline-offset-4 hover:underline"
                    onClick={() => open(task)}
                  >
                    {task.title}
                  </button>
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <TaskTime time={entry.time} />
                  {project && (
                    <Button
                      variant="link"
                      size="xs"
                      onClick={() => navigate({ project: project.id })}
                    >
                      {project.name}
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() =>
                      save({
                        type: "set-read",
                        id: entry.id,
                        read: !entry.read,
                      })
                    }
                  >
                    {entry.read ? tr("Mark unread") : tr("Mark read")}
                  </Button>
                </div>
              </div>
              {!entry.read && (
                <span
                  aria-hidden
                  className="mt-1 size-2 rounded-full bg-success"
                />
              )}
            </li>
          )
        })}
      </ul>
      {!shown.length && (
        <Empty>
          {unreadOnly
            ? tr("You are all caught up.")
            : tr("No notifications yet.")}
        </Empty>
      )}
    </Card>
  )
}
