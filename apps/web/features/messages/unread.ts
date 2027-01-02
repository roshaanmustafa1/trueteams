import type { Message, Recent } from "./data"
import { chatKey } from "./chat-key"
import type { Flags } from "./prefs"

/** The time of each conversation's newest message that is already known. */
export type Known = Record<string, number>

/**
 * What others wrote since the last look. Nothing on the first one, when it is
 * not known what is new, and nothing when a deleted message uncovers an older.
 */
export function newsIn(
  known: Known | undefined,
  recent: Recent[],
  viewer: string
): { known: Known; news: Recent[] } {
  const next: Known = { ...known }
  const news: Recent[] = []
  for (const one of recent) {
    const key = chatKey(one.chat)
    const time = one.last.time
    if (known && one.last.from !== viewer && time > (known[key] ?? 0))
      news.push(one)
    next[key] = Math.max(time, known?.[key] ?? 0)
  }
  return { known: next, news }
}

/** "Mark all as read" moves `since`, which then counts for every chat. */
export const readUpTo = (flags: Flags, since: number) =>
  Math.max(flags.read ?? 0, flags.cleared ?? 0, since)

/** Whether the conversation's newest message is one still to read. */
export const isNew = (
  last: Message | undefined,
  flags: Flags,
  since: number,
  viewer: string
) =>
  Boolean(
    last &&
    !flags.muted &&
    last.from !== viewer &&
    last.time > readUpTo(flags, since)
  )

/**
 * How many messages wait in one conversation. At least one when it is unread,
 * also while its messages are still loading or it was marked unread by hand.
 */
export function unreadCount(
  last: Message | undefined,
  messages: Message[],
  flags: Flags,
  since: number,
  viewer: string
) {
  const fresh = isNew(last, flags, since, viewer)
  if (!fresh) return flags.unread ? 1 : 0
  const from = readUpTo(flags, since)
  return Math.max(
    1,
    messages.filter(
      (m) => m.from !== viewer && m.time > from && !flags.hidden?.includes(m.id)
    ).length
  )
}
