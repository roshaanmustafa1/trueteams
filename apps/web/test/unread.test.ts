import assert from "node:assert/strict"
import { test } from "node:test"
import type { Message, Recent } from "@/features/messages/data"
import { isNew, newsIn, unreadCount } from "@/features/messages/unread"

const message = (id: string, from: string, time: number): Message => ({
  id,
  from,
  body: id,
  time,
  attachment: null,
})
const sam = { member: "sam" }
const recent = (last: Message): Recent[] => [{ chat: sam, last }]

test("only what others wrote since the last look is announced, once", () => {
  const first = newsIn(undefined, recent(message("a", "sam", 1)), "me")
  assert.deepEqual(first.news, [])
  const second = newsIn(first.known, recent(message("b", "sam", 2)), "me")
  assert.equal(second.news.length, 1)
  assert.deepEqual(
    newsIn(second.known, recent(message("b", "sam", 2)), "me").news,
    []
  )
  assert.deepEqual(
    newsIn(second.known, recent(message("c", "me", 3)), "me").news,
    []
  )
  // The first message of a chat that was empty.
  assert.equal(newsIn({}, recent(message("a", "sam", 1)), "me").news.length, 1)
})

test("deleting the newest message does not announce the one before it", () => {
  const { known } = newsIn({}, recent(message("b", "sam", 2)), "me")
  const older = newsIn(known, recent(message("a", "sam", 1)), "me")
  assert.deepEqual(older.news, [])
  assert.equal(older.known.sam, 2)
})

test("an unread conversation counts its messages", () => {
  const all = [
    message("a", "sam", 1),
    message("b", "sam", 2),
    message("c", "me", 3),
    message("d", "sam", 4),
    message("e", "sam", 5),
  ]
  const last = all.at(-1)
  const count = (flags: Parameters<typeof unreadCount>[2], since = 0) =>
    unreadCount(last, all, flags, since, "me")
  assert.equal(count({ read: 1 }), 3)
  assert.equal(count({ read: 1, hidden: ["d"] }), 2)
  assert.equal(count({ read: 1, cleared: 4 }), 1)
  assert.equal(count({ read: 5 }), 0)
  assert.equal(count({ read: 1, muted: true }), 0)
  assert.equal(count({ read: 5, unread: true }), 1)
  // "Mark all as read" also covers a chat read before.
  assert.equal(count({ read: 1 }, 5), 0)
  // Not loaded yet.
  assert.equal(unreadCount(last, [], {}, 0, "me"), 1)
  assert.equal(unreadCount(undefined, [], {}, 0, "me"), 0)
  assert.equal(isNew(all[2], {}, 0, "me"), false)
})
