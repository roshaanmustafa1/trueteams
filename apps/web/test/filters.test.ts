import assert from "node:assert/strict"
import { test } from "node:test"
import { localDay, type Task } from "@/features/dashboard/model"
import { activeFilters, defaults, filterTasks } from "@/features/kanban/filters"

const task = (id: string, owner: string, done: boolean, offset: number) =>
  ({
    id,
    title: id,
    owner,
    done,
    due: localDay(offset),
    labels: [],
    stage: done ? "Done" : "To do",
  }) as unknown as Task

test("a person's count shows only their cards of that status", () => {
  const tasks = [
    task("late", "a", false, -1),
    task("today", "a", false, 0),
    task("done late", "a", true, -1),
    task("other", "b", false, -1),
  ]
  const shown = (status: string) =>
    filterTasks(tasks, { ...defaults, owner: "a", status }).map((t) => t.id)
  assert.deepEqual(shown("Open"), ["late", "today"])
  assert.deepEqual(shown("Overdue"), ["late"])
  assert.deepEqual(shown("Completed"), ["done late"])
  assert.deepEqual(shown(""), ["late", "today", "done late"])
})

test("the chosen person counts as a filter, the order does not", () => {
  assert.equal(activeFilters(defaults), 0)
  assert.equal(activeFilters({ ...defaults, sort: "Title" }), 0)
  assert.equal(activeFilters({ ...defaults, owner: "a", due: "Today" }), 2)
})
