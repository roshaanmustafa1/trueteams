import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"
import type { Member } from "../dashboard/model"
import { Avatar } from "@/components/ui/avatar"
import { Attachment } from "./attachment"
import type { Message } from "./data"
import { clock, dayLabel } from "./parts"

/** The messages of one chat, grouped by day and by who wrote them. */
export function MessageList({
  messages,
  workspace,
  viewer,
  direct,
  seenAt,
  author,
}: {
  messages: Message[]
  workspace: string
  viewer: string
  /** A private chat, where names are known and reading is reported. */
  direct: boolean
  /** When the other person last read this private chat. */
  seenAt: string | null
  author: (id: string) => Member
}) {
  const { t } = useTranslation()
  const mine = messages.findLast((m) => m.from === viewer)
  const seen = mine && seenAt && Date.parse(seenAt) >= mine.time
  return messages.map((message, index) => {
    const previous = messages[index - 1]
    const day = dayLabel(message.time)
    const newDay = !previous || dayLabel(previous.time) !== day
    const sender = author(message.from)
    // Messages in a row from one person form one group.
    const first = newDay || previous?.from !== message.from
    const own = message.from === viewer
    const next = messages[index + 1]
    const last =
      !next || next.from !== message.from || dayLabel(next.time) !== day
    return (
      <div key={message.id} className={first ? "mt-2" : "mt-0.5"}>
        {newDay && (
          <p className="mx-auto mb-2 w-fit rounded-full bg-muted px-3 py-0.5 text-[0.6875rem] font-medium text-muted-foreground">
            {day}
          </p>
        )}
        <div className={cn("flex items-end gap-2", own && "justify-end")}>
          {!own &&
            (last ? (
              <Avatar member={sender} className="size-7" />
            ) : (
              <span aria-hidden className="w-7 shrink-0" />
            ))}
          <div
            className={cn(
              "flex max-w-[80%] min-w-0 flex-col gap-1",
              own ? "items-end" : "items-start"
            )}
          >
            {own ? (
              <span className="sr-only">{t("You")}</span>
            ) : (
              <span
                className={
                  // A private chat already names the other person.
                  first && !direct
                    ? "px-1 text-xs font-semibold text-muted-foreground"
                    : "sr-only"
                }
              >
                {sender.name}
              </span>
            )}
            {message.body !== message.attachment?.name && (
              <p
                className={cn(
                  "rounded-2xl px-3 py-2 text-sm break-words whitespace-pre-wrap",
                  own
                    ? "rounded-ee-md bg-primary text-primary-foreground"
                    : "rounded-es-md bg-muted"
                )}
              >
                {message.body}
              </p>
            )}
            {message.attachment && (
              <Attachment workspace={workspace} message={message} />
            )}
          </div>
        </div>
        {last && (
          <p
            className={cn(
              "mt-0.5 text-[0.6875rem] text-muted-foreground",
              own ? "text-end" : "ps-9"
            )}
          >
            <time dateTime={new Date(message.time).toISOString()}>
              {clock(message.time)}
            </time>
            {direct && message.id === mine?.id && (
              <span>{" · " + t(seen ? "Seen" : "Sent")}</span>
            )}
          </p>
        )}
      </div>
    )
  })
}
