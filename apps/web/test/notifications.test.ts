import assert from "node:assert/strict"
import { test } from "node:test"
import type { Dashboard } from "@/features/dashboard/model"
import {
  activityOf,
  newestActivity,
  notificationsFor,
  notificationsSince,
} from "@/features/dashboard/notifications"

const entry = (id: string, actor: string, task: string) => ({
  id,
  actor,
  task,
  action: "completed",
  time: 0,
  read: false,
})
const data = {
  viewer: { id: "me", name: "Me", role: "Owner" },
  members: [
    { id: "me", name: "Me", role: "Owner" },
    { id: "sam", name: "Sam", role: "Member" },
  ],
  tasks: [{ id: "t", title: "Task" }],
  preferences: { muted: [] },
  activity: [
    entry("1", "sam", "t"),
    entry("2", "gone", "t"),
    entry("3", "sam", "deleted"),
    entry("4", "me", "t"),
  ],
} as unknown as Dashboard

test("only unread news after the last look is announced", () => {
  const at = (id: string, actor: string, time: number, read = false) => ({
    ...entry(id, actor, "t"),
    time,
    read,
  })
  const later = {
    ...data,
    activity: [
      at("old", "sam", 1),
      at("first", "sam", 2),
      at("second", "sam", 3),
      at("read", "sam", 4, true),
      at("mine", "me", 5),
    ],
  }
  assert.deepEqual(
    notificationsSince(later, 1).map((a) => a.id),
    ["second", "first"]
  )
  assert.equal(newestActivity(later), 5)
  assert.deepEqual(notificationsSince(later, 5), [])
})

test("people who left keep their entries, deleted tasks do not", () => {
  assert.deepEqual(
    activityOf(data).map((a) => [a.id, a.by.name, Boolean(a.by.left)]),
    [
      ["1", "Sam", false],
      ["2", "Former member", true],
      ["4", "Me", false],
    ]
  )
  assert.deepEqual(
    notificationsFor(data).map((a) => a.id),
    ["1", "2"]
  )
})
