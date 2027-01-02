import { useTranslation } from "react-i18next"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { useWorkspace } from "../context"
import { MemberButton } from "../member-button"
import { assigneesOf, localDay } from "../model"
import { roleName } from "../modules"
import { glass } from "./glass"

/** Who has how much open work, beside the one with the most. */
export function Team() {
  const { t: tr } = useTranslation()
  const { data } = useWorkspace()
  const today = localDay()
  const open = data.tasks.filter((t) => !t.done)
  const people = data.members.map((member) => {
    const tasks = open.filter((t) => assigneesOf(t).includes(member.id))
    return {
      member,
      count: tasks.length,
      late: tasks.filter((t) => t.due < today).length,
    }
  })
  const most = Math.max(1, ...people.map((p) => p.count))
  return (
    <Card
      title="Team"
      className={glass}
      action={
        <span className="text-xs text-muted-foreground">
          {data.members.length} {tr("members")}
        </span>
      }
    >
      <ul>
        {people.map(({ member, count, late }) => (
          <li key={member.id} className="flex items-center gap-3 py-2.5">
            <MemberButton member={member} className="size-9" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate text-sm font-medium">{member.name}</p>
                <p className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {count} {tr("open")}
                  {late > 0 && (
                    <Badge tone="danger" className="ms-1.5">
                      {late} {tr("overdue")}
                    </Badge>
                  )}
                </p>
              </div>
              <div
                aria-hidden
                className="h-1.5 overflow-hidden rounded-full bg-border"
              >
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: (count / most) * 100 + "%" }}
                />
              </div>
              <p className="sr-only">{tr(roleName(member.role))}</p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}
