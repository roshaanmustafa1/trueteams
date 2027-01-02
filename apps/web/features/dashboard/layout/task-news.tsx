import { useEffect, useRef } from "react"
import { useTranslation } from "react-i18next"
import { Avatar } from "@/components/ui/avatar"
import { useWorkspace } from "../context"
import { newestActivity, notificationsSince } from "../notifications"

/** More than this at once are announced together. */
const SINGLE = 2

/** Announces what teammates do while the app is open. Draws nothing itself. */
export function TaskNews() {
  const { t } = useTranslation()
  const { data, notify, open } = useWorkspace()
  const seen = useRef<number>(undefined)
  useEffect(() => {
    const since = seen.current
    seen.current = Math.max(since ?? 0, newestActivity(data))
    // What came before the page was opened is on the bell.
    if (since === undefined) return
    const news = notificationsSince(data, since)
    const [newest] = news
    if (newest && news.length > SINGLE) {
      notify(
        t("{{count}} new notifications", { count: news.length }),
        newest.by.name + ": " + newest.on.title,
        {
          id: "task-news",
          mark: <Avatar member={newest.by} />,
          action: { label: t("Show"), run: () => open("notifications") },
        }
      )
      return
    }
    // Oldest first, as the last one added is shown on top.
    for (const entry of news.reverse())
      notify(
        entry.by.name + " " + t(entry.action.replace(/ ·$/, "")),
        entry.on.title,
        {
          id: "task-news:" + entry.id,
          mark: <Avatar member={entry.by} />,
          action: {
            label: t("Show"),
            run: () => open({ id: entry.on.id }),
          },
        }
      )
  }, [data, notify, open, t])
  return null
}
