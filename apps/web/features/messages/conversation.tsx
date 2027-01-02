import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { useConfirm } from "@/components/ui/confirm"
import { useStable } from "@/hooks/use-stable"
import { useActions, useBasics } from "../dashboard/context"
import type { Member } from "../dashboard/model"
import { ChatSkeleton } from "../dashboard/skeletons"
import { messagesProvider, type Chat, type Message } from "./data"
import { MessageComposer } from "./message-composer"
import { MessageList, type Shown } from "./message-list"
import { chatKey } from "./chat-key"
import { type Contact } from "./parts"
import { keepSame } from "@/lib/keep-same"
import { stillWaiting, withKnown, type Waiting } from "@/lib/still-waiting"
import { pollVisible } from "./poll-visible"
import type { ChatPrefs } from "./prefs"
import { Typing } from "./status"

const REFRESH_MS = 4000
const STATUS_MS = 3000
/** Typing stops being reported this long after the last key. */
const IDLE_MS = 4000

/** A message shown before the server has it. */
type Outgoing = Waiting & {
  message: Message
  text: string
  file: File | undefined
  /** Why it was not sent; undefined while it is on its way. */
  problem?: string | undefined
}

const isSameMessage = ({ message }: Outgoing, row: Message) =>
  row.from === message.from && row.body === message.body

/** One open chat: loads it, follows new messages and sends. */
export function Conversation({
  contact,
  prefs,
  onChanged,
}: {
  contact: Contact
  prefs: ChatPrefs
  /** A message was sent, changed or deleted here. */
  onChanged: () => void
}) {
  const { t } = useTranslation()
  const data = useBasics()
  const { notify } = useActions()
  const viewer = data.viewer.id
  const workspace = data.workspace.id
  const [all, setMessages] = useState<Message[]>()
  const [failed, setFailed] = useState(false)
  const [sent, setSent] = useState(0)
  const [outgoing, setOutgoing] = useState<Outgoing[]>([])
  // Keeps a message sent from here in place, with its picture, once saved.
  const [origins, setOrigins] = useState<
    Record<string, Pick<Shown, "shownAs" | "file">>
  >({})
  const sending = useRef(Promise.resolve())
  const open = useRef(true)
  useEffect(() => {
    open.current = true
    return () => {
      open.current = false
    }
  }, [])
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
        setMessages((now) => keepSame(now, next))
        setOutgoing((now) => stillWaiting(now, next, isSameMessage))
        setFailed(false)
      },
      () => setFailed(true)
    )
  }, [workspace, member, project, sent])

  // Without what this person deleted from their own view.
  const { cleared = 0, hidden } = prefs.flags(chat)
  const messages = all?.filter(
    (m) => m.time > cleared && !hidden?.includes(m.id)
  )
  // Also if deleted here: it has been read, and the sender is told so.
  const newest = all?.at(-1)
  const newestId = newest?.id
  const newestTime = newest?.time
  const shown = (messages || outgoing.length > 0 || undefined) && [
    ...(messages ?? []).map((m): Shown => ({ ...m, ...origins[m.id] })),
    ...outgoing.map(({ message, file, problem }): Shown => ({
      ...message,
      file,
      unsent: problem === undefined ? "sending" : { problem },
    })),
  ]
  useLayoutEffect(() => {
    const view = list.current
    if (view && follow.current) view.scrollTop = view.scrollHeight
  }, [newestId, outgoing])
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
      (next) => setOthers((now) => keepSame(now, next))
    )
  }, [workspace, member, project, newestTime, pulse])
  const typing = others.typing.length
  // Found by its id, so a message deleted meanwhile is no longer edited.
  const [editingId, setEditingId] = useState<string>()
  const editing = messages?.find((m) => m.id === editingId)
  useLayoutEffect(() => {
    const view = list.current
    if (view && follow.current) view.scrollTop = view.scrollHeight
    // The message box grows while it edits.
  }, [typing, editing?.id])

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

  /** One after another, so that they arrive in the order they were written. */
  function deliver({ message, text, file }: Outgoing) {
    sending.current = sending.current.then(async () => {
      try {
        const saved = await messagesProvider.send(
          workspace,
          viewer,
          chat,
          text,
          file
        )
        setOrigins((now) => ({
          ...now,
          [saved.id]: { shownAs: message.id, file },
        }))
        setMessages((now) =>
          now && !now.some((m) => m.id === saved.id) ? [...now, saved] : now
        )
        setOutgoing((now) =>
          now
            .filter((one) => one.message.id !== message.id)
            .map((one) => withKnown(one, [saved.id]))
        )
        onChanged()
      } catch (reason) {
        const problem =
          reason instanceof Error
            ? t(reason.message)
            : t("Could not send. Try again.")
        setOutgoing((now) =>
          now.map((one) =>
            one.message.id === message.id ? { ...one, problem } : one
          )
        )
        // Nobody would see it in a chat that has been closed.
        if (!open.current) notify(t("Message not sent"), message.body)
      }
      // Also after a failure: it may have arrived without an answer.
      setSent((n) => n + 1)
    })
  }
  function send(text: string, file?: File) {
    const one: Outgoing = {
      message: {
        id: crypto.randomUUID(),
        from: viewer,
        body: text || (file?.name.slice(0, 200) ?? ""),
        time: Date.now(),
        attachment: file
          ? { name: file.name.slice(0, 200), type: file.type, size: file.size }
          : null,
      },
      text,
      file,
      before: all && new Set(all.map((m) => m.id)),
    }
    follow.current = true
    setOutgoing((now) => [...now, one])
    deliver(one)
  }
  function retry(id: string) {
    const one = outgoing.find((o) => o.message.id === id)
    if (!one) return
    setOutgoing((now) =>
      now.map((o) => (o.message.id === id ? { ...o, problem: undefined } : o))
    )
    deliver(one)
  }

  /** Shows the change at once; the next answer from the server confirms it. */
  function changed(next: (now: Message[]) => Message[]) {
    setMessages((now) => now && next(now))
    // A list that was asked for before the change would undo it.
    setSent((n) => n + 1)
    onChanged()
  }
  async function edit(id: string, text: string) {
    try {
      const saved = await messagesProvider.edit(workspace, chat, id, text)
      changed((now) => now.map((m) => (m.id === id ? saved : m)))
      return null
    } catch (reason) {
      return t(reason instanceof Error ? reason.message : "Try again.")
    }
  }
  const [confirm, confirmDialog] = useConfirm()
  const remove = useStable(async (id: string, everyone: boolean) => {
    const yes = await confirm({
      title: t(
        everyone
          ? "Delete this message for everyone? This cannot be undone."
          : "Delete this message for you? Others keep their copy."
      ),
      action: t("Delete"),
    })
    if (!yes) return
    if (everyone)
      try {
        await messagesProvider.remove(workspace, chat, id)
        changed((now) => now.filter((m) => m.id !== id))
      } catch (reason) {
        // It may be gone already, or nobody knows: show what the server has.
        changed((now) => now)
        notify(
          t("Could not delete the message"),
          t(reason instanceof Error ? reason.message : "Try again.")
        )
        return
      }
    else prefs.hide(chat, id)
    // Its menu, which had the focus, is gone.
    list.current?.focus({ preventScroll: true })
  })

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
          {!shown?.length && (shown || failed) && (
            <p className="py-4 text-center text-sm text-muted-foreground">
              {shown
                ? t("No messages yet. Say hello.")
                : t("Could not load messages.")}
            </p>
          )}
          {shown && (
            <MessageList
              messages={shown}
              workspace={workspace}
              viewer={viewer}
              direct={Boolean(member)}
              seenAt={others.readAt}
              author={author}
              onRetry={retry}
              onEdit={setEditingId}
              onDelete={remove}
              onRemove={(id) =>
                setOutgoing((now) => now.filter((o) => o.message.id !== id))
              }
            />
          )}
          {others.typing.map((id) => (
            <div key={id} className="mt-3">
              <Typing member={author(id)} />
            </div>
          ))}
        </div>
      </div>
      <MessageComposer
        name={contact.name}
        stale={failed && Boolean(messages)}
        onType={reportTyping}
        onSend={send}
        editing={editing}
        onEdit={edit}
        onEditEnd={(id) =>
          setEditingId((now) => (now === id ? undefined : now))
        }
      />
      {confirmDialog}
    </>
  )
}
