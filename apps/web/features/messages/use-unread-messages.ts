import { useEffect, useState } from "react"
import { chatKey } from "./chat-key"
import { messagesProvider, type Message, type Recent } from "./data"

/**
 * The messages of each unread conversation, to count them. The chat list only
 * has the newest one, so a conversation is read once more when that changes.
 */
export function useUnreadMessages(workspace: string, unread: Recent[]) {
  const [loaded, setLoaded] = useState<
    Record<string, { last: string; messages: Message[] }>
  >({})
  const wanted = unread
    .map((one) => chatKey(one.chat) + ":" + one.last.id)
    .join()
  useEffect(() => {
    let active = true
    async function load() {
      // One after another: coming back to many unread chats is no burst.
      for (const { chat, last } of unread) {
        const key = chatKey(chat)
        if (loaded[key]?.last === last.id) continue
        // Without an answer the chat counts as one unread message.
        const messages = await messagesProvider
          .list(workspace, chat)
          .catch(() => undefined)
        if (!active) return
        if (messages)
          setLoaded((now) => ({ ...now, [key]: { last: last.id, messages } }))
      }
    }
    void load()
    return () => {
      active = false
    }
    // `wanted` says which newest messages there are; the rest is made anew on
    // every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspace, wanted])
  return loaded
}
