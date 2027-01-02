import {
  chatStatusResponseSchema,
  messageSchema,
  type ChatStatus,
  type MessageRecord,
} from "@trueteams/api-contracts"
import { base64Of, readDataUrl } from "@/lib/files"
import {
  confirmWrite,
  connected,
  requestFile,
  requestJson,
  requestVoid,
} from "../api/client"

export type Message = {
  id: string
  from: string
  body: string
  time: number
  attachment: { name: string; type: string; size: number } | null
  edited?: boolean
}

/** A member's private chat, a project's channel, or null for the whole team. */
export type Chat = { member: string } | { project: string } | null

/** A conversation and its newest message. */
export type Recent = { chat: Chat; last: Message }

const toMessage = (m: MessageRecord): Message => ({
  id: m.id,
  from: m.senderId,
  body: m.text,
  time: Date.parse(m.createdAt),
  attachment: m.attachment,
  edited: m.editedAt !== null,
})

export interface MessagesProvider {
  /** Says "I am here" and, for an open chat, how far I read and if I type. */
  status(
    workspace: string,
    open?: { chat: Chat; typing: boolean; readAt: number | undefined }
  ): Promise<ChatStatus>
  recent(workspace: string, viewer: string): Promise<Recent[]>
  list(workspace: string, chat: Chat): Promise<Message[]>
  send(
    workspace: string,
    viewer: string,
    chat: Chat,
    body: string,
    file?: File
  ): Promise<Message>
  /** Changes the words of a message the viewer sent. */
  edit(
    workspace: string,
    chat: Chat,
    messageId: string,
    body: string
  ): Promise<Message>
  /** Deletes a message the viewer sent, for everyone. */
  remove(workspace: string, chat: Chat, messageId: string): Promise<void>
  /** The bytes of a message's attachment. */
  file(workspace: string, messageId: string): Promise<Blob>
}

const base = (workspace: string) =>
  "/api/v1/workspaces/" + workspace + "/messages"

const api: MessagesProvider = {
  async status(workspace, open) {
    const chat = open?.chat
    return requestJson(base(workspace) + "/status", chatStatusResponseSchema, {
      body: open
        ? {
            chat: !chat
              ? {}
              : "member" in chat
                ? { to: chat.member }
                : { projectId: chat.project },
            typing: open.typing,
            ...(open.readAt !== undefined && {
              readAt: new Date(open.readAt).toISOString(),
            }),
          }
        : {},
    })
  },
  async list(workspace, chat) {
    const query = !chat
      ? ""
      : "member" in chat
        ? "?with=" + encodeURIComponent(chat.member)
        : "?project=" + encodeURIComponent(chat.project)
    const rows = await requestJson(
      base(workspace) + query,
      messageSchema.array()
    )
    return rows.map(toMessage)
  },
  async recent(workspace, viewer) {
    const rows = await requestJson(
      base(workspace) + "/recent",
      messageSchema.array()
    )
    return rows.map((m) => ({
      chat: m.projectId
        ? { project: m.projectId }
        : m.recipientId
          ? { member: m.senderId === viewer ? m.recipientId : m.senderId }
          : null,
      last: toMessage(m),
    }))
  },
  async file(workspace, messageId) {
    return requestFile(
      base(workspace) + "/" + encodeURIComponent(messageId) + "/attachment"
    )
  },
  async edit(workspace, _chat, messageId, body) {
    return toMessage(
      await confirmWrite(
        requestJson(
          base(workspace) + "/" + encodeURIComponent(messageId),
          messageSchema,
          { method: "PATCH", body: { text: body } }
        )
      )
    )
  },
  async remove(workspace, _chat, messageId) {
    await confirmWrite(
      requestVoid(base(workspace) + "/" + encodeURIComponent(messageId), {
        method: "DELETE",
      })
    )
  },
  async send(workspace, _viewer, chat, body, file) {
    const audience = !chat
      ? {}
      : "member" in chat
        ? { to: chat.member }
        : { projectId: chat.project }
    const attachment = file && {
      name: file.name.slice(0, 200),
      data: base64Of(await readDataUrl(file)),
    }
    const saved = await confirmWrite(
      requestJson(base(workspace), messageSchema, {
        body: { text: body, ...audience, ...(attachment && { attachment }) },
      })
    )
    return toMessage(saved)
  },
}

// The demo keeps its chat in this browser.
const demoPrefix = (workspace: string) =>
  "worklane:messages:v1:" + workspace + ":"
function demoKey(workspace: string, chat: Chat) {
  const name = !chat
    ? "team"
    : "member" in chat
      ? "member:" + chat.member
      : "project:" + chat.project
  return demoPrefix(workspace) + name
}
const demoFile = (workspace: string, id: string) =>
  "worklane:message-file:" + workspace + ":" + id
function demoChat(name: string): Chat {
  const [kind, id = ""] = name.split(":")
  return kind === "member"
    ? { member: id }
    : kind === "project"
      ? { project: id }
      : null
}
function readDemo(key: string): Message[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]")
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}
const demo: MessagesProvider = {
  // The demo has nobody else to be online.
  async status() {
    return { presence: {}, typing: [], readAt: null }
  },
  async recent(workspace) {
    const prefix = demoPrefix(workspace)
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(prefix))
      .flatMap((key) => {
        const last = readDemo(key).at(-1)
        return last ? [{ chat: demoChat(key.slice(prefix.length)), last }] : []
      })
  },
  async list(workspace, chat) {
    return readDemo(demoKey(workspace, chat))
  },
  async file(workspace, messageId) {
    const saved = localStorage.getItem(demoFile(workspace, messageId))
    if (!saved) throw new Error("This file no longer exists.")
    return (await fetch(saved)).blob()
  },
  async edit(workspace, chat, messageId, body) {
    const key = demoKey(workspace, chat)
    const all = readDemo(key)
    const old = all.find((m) => m.id === messageId)
    if (!old) throw new Error("This message no longer exists.")
    const next = { ...old, body, edited: true }
    localStorage.setItem(
      key,
      JSON.stringify(all.map((m) => (m === old ? next : m)))
    )
    return next
  },
  async remove(workspace, chat, messageId) {
    const key = demoKey(workspace, chat)
    localStorage.setItem(
      key,
      JSON.stringify(readDemo(key).filter((m) => m.id !== messageId))
    )
    localStorage.removeItem(demoFile(workspace, messageId))
  },
  async send(workspace, viewer, chat, body, file) {
    const key = demoKey(workspace, chat)
    const message = {
      id: crypto.randomUUID(),
      from: viewer,
      body: body.trim() || file?.name || "",
      time: Date.now(),
      attachment: file
        ? { name: file.name, type: file.type, size: file.size }
        : null,
    }
    if (file)
      try {
        localStorage.setItem(
          demoFile(workspace, message.id),
          await readDataUrl(file)
        )
      } catch {
        throw new Error("This browser has no room left for the file.")
      }
    localStorage.setItem(
      key,
      JSON.stringify([...readDemo(key), message].slice(-200))
    )
    return message
  },
}

export const messagesProvider = connected ? api : demo
