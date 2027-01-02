import {
  Maximize2Icon,
  Minimize2Icon,
  XIcon,
} from "@/components/icons/hover-icons"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"
import { useActions, useBasics } from "../dashboard/context"
import { ChatMenu } from "./chat-menu"
import { Conversation } from "./conversation"
import type { Chat } from "./data"
import { chatKey } from "./chat-key"
import { ContactAvatar, contacts } from "./parts"
import type { ChatPrefs } from "./prefs"
import { RecipientPicker } from "./recipient-picker"
import { statusText, type Presence } from "./status"
import { iconButton, windowClass } from "./styles"

/** The floating window beside the dock: a recipient picker or one chat. */
export function ChatWindow({
  target,
  prefs,
  presence,
  lastTime,
  onChanged,
}: {
  target: Chat | "new"
  prefs: ChatPrefs
  presence: Record<string, Presence>
  /** The newest message of the open conversation, if any. */
  lastTime: number | undefined
  onChanged: () => void
}) {
  const { t } = useTranslation()
  const { openChat } = useActions()
  const data = useBasics()
  const [large, setLarge] = useState(false)
  const { people, teams } = contacts(data)
  const contact =
    target === "new"
      ? undefined
      : [...people, ...teams].find((c) => chatKey(c.chat) === chatKey(target))
  // The person or project has gone since the window was opened.
  if (target !== "new" && !contact) return null
  const title = contact?.name ?? t("New message")
  return (
    <section
      aria-label={title}
      className={cn(
        windowClass,
        "fixed inset-x-[5px] bottom-[5px] h-[32rem] max-h-[calc(100svh-5rem)] sm:static",
        large ? "sm:h-[40rem] sm:w-[36rem]" : "sm:w-72",
        "motion-safe:animate-in motion-safe:transition-[width,height] motion-safe:duration-400 motion-safe:ease-out motion-safe:fade-in motion-safe:slide-in-from-bottom-4"
      )}
      onKeyDown={(event) => {
        // Not for a menu or question opened from here, which closes itself.
        if (
          event.key === "Escape" &&
          event.currentTarget.contains(event.target as Node)
        )
          openChat(undefined)
      }}
    >
      <header className="flex h-14 shrink-0 items-center gap-0.5 border-b ps-3 pe-2">
        {contact && (
          <ContactAvatar
            contact={contact}
            className="size-9"
            presence={presence[contact.member?.id ?? ""]}
          />
        )}
        <div className={cn("min-w-0 flex-1", contact ? "ps-2" : "ps-1")}>
          <h2 className="truncate text-sm leading-tight font-semibold">
            {title}
          </h2>
          {contact && (
            <p className="truncate text-xs text-muted-foreground">
              {contact.member
                ? statusText(presence[contact.member.id])
                : contact.detail}
            </p>
          )}
        </div>
        {contact && (
          <ChatMenu
            chat={contact.chat}
            name={contact.name}
            prefs={prefs}
            unread={false}
            lastTime={lastTime}
            onCleared={() => openChat(undefined)}
          />
        )}
        <button
          type="button"
          aria-label={
            large ? t("Make window smaller") : t("Make window larger")
          }
          className={cn(iconButton, "max-sm:hidden")}
          onClick={() => setLarge(!large)}
        >
          {large ? (
            <Minimize2Icon className="size-4" />
          ) : (
            <Maximize2Icon className="size-4" />
          )}
        </button>
        <button
          type="button"
          aria-label={t("Close chat")}
          className={iconButton}
          onClick={() => openChat(undefined)}
        >
          <XIcon className="size-4" />
        </button>
      </header>
      {contact ? (
        <Conversation
          key={chatKey(contact.chat)}
          contact={contact}
          prefs={prefs}
          onChanged={onChanged}
        />
      ) : (
        <RecipientPicker all={[...people, ...teams]} presence={presence} />
      )}
    </section>
  )
}
