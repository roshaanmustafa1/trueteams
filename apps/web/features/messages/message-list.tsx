import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"
import type { Member } from "../dashboard/model"
import { Avatar } from "@/components/ui/avatar"
import { Attachment } from "./attachment"
import type { Message } from "./data"
import { MessageMenu } from "./message-menu"
import { clock, dayLabel } from "./parts"

/** A message as the chat shows it. */
export type Shown = Message & {
  /** The id it was first shown under, before the server gave it its own. */
  shownAs?: string
  file?: File | undefined
  /** Not on the server: on its way, or why it was not sent. */
  unsent?: "sending" | { problem: string }
}

/** The messages of one chat, grouped by day and by who wrote them. */
export function MessageList({
  messages,
  workspace,
  viewer,
  direct,
  seenAt,
  author,
  onRetry,
  onRemove,
  onEdit,
  onDelete,
}: {
  messages: Shown[]
  workspace: string
  viewer: string
  /** A private chat, where names are known and reading is reported. */
  direct: boolean
  /** When the other person last read this private chat. */
  seenAt: string | null
  author: (id: string) => Member
  onRetry: (id: string) => void
  onRemove: (id: string) => void
  /** Opens it in the message box. Must keep its identity, like onDelete. */
  onEdit: (id: string) => void
  /** Asks first. Must keep its identity, as each message has a menu. */
  onDelete: (id: string, everyone: boolean) => void
}) {
  const { t } = useTranslation()
  const mine = messages.findLast((m) => m.from === viewer && !m.unsent)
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
    const worded = message.body !== message.attachment?.name
    const menu = !message.unsent && (
      <MessageMenu
        id={message.id}
        own={own}
        editable={worded}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    )
    return (
      <div
        key={message.shownAs ?? message.id}
        className={first ? "mt-2" : "mt-0.5"}
      >
        {newDay && (
          <Badge tone="muted" className="mx-auto mb-2 block">
            {day}
          </Badge>
        )}
        <div
          className={cn(
            "group/message flex items-end gap-2",
            own && "justify-end"
          )}
        >
          {own && menu}
          {!own &&
            (last ? (
              <Avatar member={sender} className="size-7" />
            ) : (
              <span aria-hidden className="w-7 shrink-0" />
            ))}
          <div
            className={cn(
              "flex max-w-[80%] min-w-0 flex-col gap-1",
              own ? "items-end" : "items-start",
              message.unsent && "opacity-70"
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
            {worded && (
              <p
                className={cn(
                  "max-w-full rounded-2xl px-3 py-2 text-sm break-words whitespace-pre-wrap",
                  own
                    ? "rounded-ee-md bg-button text-button-foreground"
                    : "rounded-es-md bg-muted"
                )}
              >
                {message.body}
              </p>
            )}
            {message.attachment && (
              <Attachment
                workspace={workspace}
                message={message}
                local={message.file}
              />
            )}
          </div>
          {!own && menu}
        </div>
        {typeof message.unsent === "object" ? (
          <div
            role="alert"
            className="mt-0.5 flex flex-wrap items-center justify-end gap-x-1 text-end text-xs text-destructive"
          >
            <span>{message.unsent.problem}</span>
            <Button
              size="xs"
              variant="ghost"
              onClick={() => onRetry(message.id)}
            >
              {t("Try again")}
            </Button>
            <Button
              size="xs"
              variant="ghost"
              onClick={() => onRemove(message.id)}
            >
              {t("Remove")}
            </Button>
          </div>
        ) : (
          (last || message.edited) && (
            <p
              className={cn(
                "mt-0.5 text-[0.6875rem] text-muted-foreground",
                own ? "text-end" : "ps-9"
              )}
            >
              {message.unsent ? (
                t("Sending…")
              ) : (
                <time dateTime={new Date(message.time).toISOString()}>
                  {clock(message.time)}
                </time>
              )}
              {message.edited && <span>{" · " + t("Edited")}</span>}
              {direct && message.id === mine?.id && (
                <span>{" · " + t(seen ? "Seen" : "Sent")}</span>
              )}
            </p>
          )
        )}
      </div>
    )
  })
}
