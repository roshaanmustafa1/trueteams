import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { useWorkspace } from "../dashboard/context"
import type { Member } from "../dashboard/model"
import { canWrite } from "../dashboard/modules"
import { ChatSkeleton } from "../dashboard/skeletons"
import { messagesProvider, type Chat, type Message } from "./data"
import { MessageComposer } from "./message-composer"
import { MessageList } from "./message-list"
import { chatKey, type Contact } from "./parts"
import { pollVisible } from "./poll-visible"
import type { ChatPrefs } from "./prefs"
import { Typing } from "./status"

const REFRESH_MS = 4000
const STATUS_MS = 3000
/** Typing stops being reported this long after the last key. */
const IDLE_MS = 4000

/** One open chat: loads it, follows new messages and sends. */
export function Conversation({
  contact,
  prefs,
  onSent,
}: {
  contact: Contact
  prefs: ChatPrefs
  onSent: () => void
}) {
  const { t } = useTranslation()
  const { data } = useWorkspace()
  const workspace = data.workspace.id
  const [all, setMessages] = useState<Message[]>()
  const [failed, setFailed] = useState(false)
  const [sent, setSent] = useState(0)
  const list = useRef<HTMLDivElement>(null)
  // Follow new messages unless the reader has scrolled up to older ones.
  const follow = useRef(true)
  const [others, setOthers] = useState<{
    typing: string[]
    readAt: string | null
  }>({ typing: [], readAt: null })
  // Changes when I start or stop typing, to report it at once.
  const [pulse, setPulse] = useState(0)
  const lastKey = useRef(0)
  // The object is new on every render; its two ids identify the conversation.
  const chat = contact.chat
  const member = chat && "member" in chat ? chat.member : undefined
  const project = chat && "project" in chat ? chat.project : undefined

  useEffect(() => {
    const target: Chat = member ? { member } : project ? { project } : null
    return pollVisible(
      REFRESH_MS,
      () => messagesProvider.list(workspace, target),
      (next) => {
        setMessages(next)
        setFailed(false)
      },
      () => setFailed(true)
    )
  }, [workspace, member, project, sent])

  // Without what this person deleted from their own view.
  const cleared = prefs.flags(chat).cleared ?? 0
  const messages = all?.filter((m) => m.time > cleared)
  const newest = messages?.at(-1)
  const newestId = newest?.id
  const newestTime = newest?.time
  useLayoutEffect(() => {
    const view = list.current
    if (view && follow.current) view.scrollTop = view.scrollHeight
  }, [newestId])
  useEffect(() => {
    const target: Chat = member ? { member } : project ? { project } : null
    return pollVisible(
      STATUS_MS,
      () =>
        messagesProvider.status(workspace, {
          chat: target,
          typing: Date.now() - lastKey.current < IDLE_MS,
          readAt: newestTime,
        }),
      setOthers
    )
  }, [workspace, member, project, newestTime, pulse])
  const typing = others.typing.length
  useLayoutEffect(() => {
    const view = list.current
    if (view && follow.current) view.scrollTop = view.scrollHeight
  }, [typing])

  function reportTyping(text: string) {
    const was = Date.now() - lastKey.current < IDLE_MS
    lastKey.current = text ? Date.now() : 0
    if (was !== Boolean(text)) setPulse((n) => n + 1)
  }

  const key = chatKey(chat)
  useEffect(() => {
    if (newestTime !== undefined)
      prefs.seen(member ? { member } : project ? { project } : null, newestTime)
    // prefs is new on every render; only a newer message matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, newestTime])

  async function send(body: string, file?: File) {
    await messagesProvider.send(workspace, data.viewer.id, chat, body, file)
    follow.current = true
    setSent((n) => n + 1)
    onSent()
  }

  const author = (id: string): Member =>
    data.members.find((m) => m.id === id) ?? {
      id,
      name: t("Former member"),
      role: "Member",
    }

  return (
    <>
      <div
        ref={list}
        role="log"
        aria-label={t("Messages with {{name}}", { name: contact.name })}
        tabIndex={0}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-2 focus-visible:outline-ring"
        onScroll={(event) => {
          const view = event.currentTarget
          follow.current =
            view.scrollHeight - view.scrollTop - view.clientHeight < 80
        }}
      >
        {/* A short chat sits just above the box, not at the far top. */}
        <div className="mt-auto">
          {!messages && !failed && <ChatSkeleton />}
          {!messages?.length && (messages || failed) && (
            <p className="py-4 text-center text-sm text-muted-foreground">
              {messages
                ? t("No messages yet. Say hello.")
                : t("Could not load messages.")}
            </p>
          )}
          {messages && (
            <MessageList
              messages={messages}
              workspace={workspace}
              viewer={data.viewer.id}
              direct={Boolean(member)}
              seenAt={others.readAt}
              author={author}
            />
          )}
          {others.typing.map((id) => (
            <div key={id} className="mt-3">
              <Typing member={author(id)} />
            </div>
          ))}
        </div>
      </div>
      {!canWrite(data.viewer.role) ? (
        <p className="border-t p-3 text-center text-sm text-muted-foreground">
          {t("Your role can read messages but not send them.")}
        </p>
      ) : (
        <MessageComposer
          name={contact.name}
          stale={failed && Boolean(messages)}
          onType={reportTyping}
          onSend={send}
        />
      )}
    </>
  )
}
