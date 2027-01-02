import { AlertCount } from "@/components/ui/badge"
import { SearchInput } from "@/components/ui/search-input"
import { RubberSegment } from "@/components/react-bits/rubber-segment"
import { Star, BellOff } from "lucide-react"
import { EllipsisIcon, SquarePenIcon } from "@/components/icons/hover-icons"
import { StateIcon } from "@/components/icons/state-icon"
import { memo, useEffect, useRef, useState } from "react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useStable } from "@/hooks/use-stable"
import { keepSame } from "@/lib/keep-same"
import { cn } from "@/lib/utils"
import { useActions, useBasics, useChat } from "../dashboard/context"
import { Avatar } from "@/components/ui/avatar"
import { ChatMenu } from "./chat-menu"
import { ChatWindow } from "./chat-window"
import { iconButton, windowClass } from "./styles"
import { useChatPrefs } from "./prefs"
import { pollVisible } from "./poll-visible"
import { messagesProvider, type Chat, type Recent } from "./data"
import { chatKey } from "./chat-key"
import { ContactAvatar, contacts, listTime } from "./parts"
import { PresenceDot, type Presence } from "./status"
import { isNew, newsIn, unreadCount, type Known } from "./unread"
import { useUnreadMessages } from "./use-unread-messages"
import { useTranslation } from "react-i18next"

const REFRESH_MS = 4000
const COLLAPSED_MS = 15_000
const HEARTBEAT_MS = 30_000
const tabs = ["Direct", "Teams", "Archived"] as const

/** The messaging bar in the corner of every page, with its chat window. */
export const MessagingDock = memo(function MessagingDock() {
  const { t } = useTranslation()
  const { navigate, notify, openChat, setDock } = useActions()
  const { chat, dock } = useChat()
  const data = useBasics()
  const workspace = data.workspace.id
  const viewer = data.viewer.id
  const prefs = useChatPrefs(
    "worklane:messages:prefs:" + workspace + ":" + viewer
  )
  const [recent, setRecent] = useState<Recent[]>([])
  const [sent, setSent] = useState(0)
  const [tab, setTab] = useState<(typeof tabs)[number]>("Direct")
  const [query, setQuery] = useState("")
  const [presence, setPresence] = useState<Record<string, Presence>>({})

  useEffect(() => {
    return pollVisible(
      HEARTBEAT_MS,
      () => messagesProvider.status(workspace),
      (next) => setPresence((now) => keepSame(now, next.presence))
    )
  }, [workspace])

  const { people, teams } = contacts(data)
  const all = [...people, ...teams]
  const known = useRef<Known>(undefined)
  /** Shows the newest messages, and announces those of chats not open. */
  const receive = useStable((next: Recent[]) => {
    setRecent((now) => keepSame(now, next))
    const { known: later, news } = newsIn(known.current, next, viewer)
    known.current = later
    for (const { chat: from, last } of news) {
      const key = chatKey(from)
      const contact = all.find((c) => chatKey(c.chat) === key)
      const open = chat !== undefined && chat !== "new" && chatKey(chat) === key
      if (!contact || open || prefs.flags(from).muted) continue
      notify(
        contact.name,
        contact.member ? last.body : authorOf(last.from) + ": " + last.body,
        {
          id: "message:" + key,
          mark: <ContactAvatar contact={contact} className="size-9" />,
          action: { label: t("Reply"), run: () => openChat(from) },
        }
      )
    }
  })
  useEffect(() => {
    return pollVisible(
      dock ? REFRESH_MS : COLLAPSED_MS,
      () => messagesProvider.recent(workspace, viewer),
      receive
    )
  }, [workspace, viewer, sent, dock, receive])

  const newestOf = (target: Chat) =>
    recent.find((r) => chatKey(r.chat) === chatKey(target))?.last
  /** The newest message this person has not deleted. */
  const lastOf = (target: Chat) => {
    const last = newestOf(target)
    return last && last.time > (prefs.flags(target).cleared ?? 0)
      ? last
      : undefined
  }
  const authorOf = (id: string) =>
    data.members.find((m) => m.id === id)?.name.split(" ")[0] ??
    t("Former member")
  const arrived = useUnreadMessages(
    workspace,
    recent.filter((r) =>
      isNew(r.last, prefs.flags(r.chat), prefs.since, viewer)
    )
  )
  const unreadIn = (target: Chat) =>
    unreadCount(
      newestOf(target),
      arrived[chatKey(target)]?.messages ?? [],
      prefs.flags(target),
      prefs.since,
      viewer
    )
  const contactsOf = (name: (typeof tabs)[number]) =>
    name === "Archived"
      ? all.filter((c) => prefs.flags(c.chat).archived)
      : (name === "Direct" ? people : teams).filter(
          (c) => !prefs.flags(c.chat).archived
        )
  const unreadOn = (list: { chat: Chat }[]) =>
    list.reduce((sum, c) => sum + unreadIn(c.chat), 0)
  const unread = unreadOn(all)
  const needle = query.trim().toLowerCase()
  // Newest conversations first; the rest keep their order below them.
  const starred = (c: { chat: Chat }) => Number(!!prefs.flags(c.chat).starred)
  const rows = contactsOf(tab)
    .filter((c) => c.name.toLowerCase().includes(needle))
    .sort(
      (a, b) =>
        starred(b) - starred(a) ||
        (lastOf(b.chat)?.time ?? 0) - (lastOf(a.chat)?.time ?? 0)
    )

  return (
    <div className="pointer-events-none fixed end-[5px] bottom-[5px] z-20 flex items-end gap-[5px]">
      {chat !== undefined && (
        <ChatWindow
          target={chat}
          prefs={prefs}
          presence={presence}
          lastTime={chat === "new" ? undefined : newestOf(chat)?.time}
          onChanged={() => setSent((n) => n + 1)}
        />
      )}
      <section
        aria-label={t("Messaging")}
        className={cn(
          windowClass,
          "w-72 motion-safe:transition-[height,border-radius] motion-safe:duration-400 motion-safe:ease-out",
          // Both heights are fixed, so that opening and closing can animate.
          // Closed it is a pill: half its height, as rounded-full cannot animate.
          // On a phone it then stays narrow, so it covers less of the board.
          dock
            ? "h-[36rem] max-h-[calc(100svh-5rem)]"
            : "h-14 rounded-[1.75rem] max-sm:w-52",
          // A chat takes the whole width of a phone.
          chat !== undefined && "max-sm:hidden"
        )}
      >
        <header
          className={cn(
            "flex h-14 shrink-0 items-center gap-0.5 px-3",
            dock && "border-b"
          )}
        >
          <button
            type="button"
            aria-expanded={dock}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 self-stretch text-start focus-visible:outline-ring"
            onClick={() => setDock(!dock)}
          >
            <span className="relative shrink-0">
              <Avatar member={data.viewer} />
              <PresenceDot online />
            </span>
            <span className="text-[0.9375rem] font-semibold tracking-tight">
              {t("Messaging")}
            </span>
            {unread > 0 && (
              <>
                <AlertCount count={unread} />
                <span className="sr-only">
                  {t("{{count}} unread", { count: unread })}
                </span>
              </>
            )}
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={t("Messaging options")}
              className={cn(iconButton, !dock && "max-sm:hidden")}
            >
              <EllipsisIcon className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={prefs.readAll}>
                {t("Mark all as read")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("Team")}>
                {t("Add team member")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <button
            type="button"
            aria-label={t("New message")}
            title={t("New message")}
            className={cn(iconButton, !dock && "max-sm:hidden")}
            onClick={() => openChat("new")}
          >
            <SquarePenIcon className="size-4" />
          </button>
          <button
            type="button"
            aria-label={dock ? t("Collapse messaging") : t("Expand messaging")}
            className={iconButton}
            onClick={() => setDock(!dock)}
          >
            <StateIcon
              icon={dock ? "chevron-down" : "chevron-up"}
              className="size-4"
            />
          </button>
        </header>
        {/* Always rendered, so it slides out of sight instead of vanishing. */}
        <div inert={!dock} className="flex min-h-0 flex-1 flex-col">
          <SearchInput
            label={t("Search messages")}
            value={query}
            onChange={setQuery}
            className="mx-3 mt-3 shrink-0"
            inputClassName="h-9"
          />
          <div className="m-3 mb-2 shrink-0">
            <RubberSegment
              id="messages"
              fill
              label={t("Messaging")}
              options={tabs.map((name) => ({
                value: name,
                label: t(name),
                count: unreadOn(contactsOf(name)),
              }))}
              value={tab}
              onChange={(name) => setTab(name)}
            />
          </div>
          <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-2">
            {rows.map((contact) => {
              const last = lastOf(contact.chat)
              const count = unreadIn(contact.chat)
              const fresh = count > 0
              return (
                <li key={chatKey(contact.chat)} className="group relative">
                  <button
                    type="button"
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 text-start transition-colors hover:bg-muted focus-visible:outline-ring",
                      chat !== undefined &&
                        chat !== "new" &&
                        chatKey(chat) === chatKey(contact.chat) &&
                        "bg-primary/10 hover:bg-primary/10"
                    )}
                    onClick={() => openChat(contact.chat)}
                  >
                    <ContactAvatar
                      contact={contact}
                      className="size-11"
                      presence={presence[contact.member?.id ?? ""]}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span
                          className={cn(
                            "min-w-0 flex-1 truncate text-sm font-medium",
                            fresh && "font-bold"
                          )}
                        >
                          {contact.name}
                        </span>
                        {prefs.flags(contact.chat).starred && (
                          <span title={t("Starred")}>
                            <Star className="size-3" aria-hidden />
                            <span className="sr-only">{t("Starred")}</span>
                          </span>
                        )}
                        {prefs.flags(contact.chat).muted && (
                          <span title={t("Muted")}>
                            <BellOff className="size-3" aria-hidden />
                            <span className="sr-only">{t("Muted")}</span>
                          </span>
                        )}
                        {last && (
                          <span className="shrink-0 text-[0.6875rem] text-muted-foreground tabular-nums">
                            {listTime(last.time)}
                          </span>
                        )}
                      </span>
                      <span className="flex items-center gap-2">
                        <span
                          className={cn(
                            "min-w-0 flex-1 truncate text-xs text-muted-foreground",
                            fresh && "font-semibold text-foreground"
                          )}
                        >
                          {!last
                            ? contact.detail
                            : prefs
                                  .flags(contact.chat)
                                  .hidden?.includes(last.id)
                              ? t("Message deleted")
                              : (last.from === viewer
                                  ? t("You")
                                  : authorOf(last.from)) +
                                ": " +
                                last.body}
                        </span>
                        {fresh && (
                          <>
                            <AlertCount count={count} />
                            <span className="sr-only">
                              {t("{{count}} unread", { count })}
                            </span>
                          </>
                        )}
                      </span>
                    </span>
                  </button>
                  <ChatMenu
                    chat={contact.chat}
                    name={contact.name}
                    prefs={prefs}
                    unread={fresh}
                    lastTime={newestOf(contact.chat)?.time}
                    onCleared={() => {
                      if (
                        chat !== undefined &&
                        chat !== "new" &&
                        chatKey(chat) === chatKey(contact.chat)
                      )
                        openChat(undefined)
                    }}
                    className="absolute end-2 top-1.5 bg-card opacity-0 shadow-soft group-hover:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100 [@media(hover:none)]:opacity-100"
                  />
                </li>
              )
            })}
            {!rows.length && (
              <li className="px-4 py-6 text-center text-sm text-muted-foreground">
                {needle ? t("No match") : t("No one else is here yet.")}
              </li>
            )}
          </ul>
        </div>
      </section>
    </div>
  )
})
