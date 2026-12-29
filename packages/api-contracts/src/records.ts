import { z } from "zod"
import {
  calendarDaySchema,
  idSchema as id,
  nonEmptyStringSchema,
  textSchema,
  timestampSchema,
} from "@trueteams/validation"
import {
  pageQuerySchema,
  pageSchema,
  taskPriorities,
  taskStages,
} from "./work.js"

/** Documents, time, issues, test cases and reports under /api/v1. */
export const issueSeverities = ["Critical", "High", "Medium", "Low"] as const
export const issueStatuses = [
  "Open",
  "In progress",
  "Resolved",
  "Closed",
] as const
export const testResults = ["Not run", "Passed", "Failed"] as const

/** Null means "not linked". */
const link = id.nullable()
const title = nonEmptyStringSchema.max(120)
const longText = textSchema.trim().max(5000)
const minutes = z.int().min(1).max(1440)
const note = textSchema.trim().max(200)

export const documentInputSchema = z.strictObject({
  title,
  body: textSchema.max(20000).default(""),
  projectId: link.default(null),
})
export const documentPatchSchema = z.strictObject({
  version: z.int().positive(),
  title: title.optional(),
  body: textSchema.max(20000).optional(),
  projectId: link.optional(),
})
export const documentQuerySchema = pageQuerySchema.extend({
  projectId: id.optional(),
  query: textSchema.trim().max(120).optional(),
})
export const timeInputSchema = z.strictObject({
  taskId: id,
  day: calendarDaySchema,
  minutes,
  note: note.default(""),
})
export const timePatchSchema = z.strictObject({
  taskId: id.optional(),
  day: calendarDaySchema.optional(),
  minutes: minutes.optional(),
  note: note.optional(),
})
export const timeQuerySchema = pageQuerySchema.extend({
  taskId: id.optional(),
  userId: id.optional(),
  from: calendarDaySchema.optional(),
  to: calendarDaySchema.optional(),
})
export const timerStartSchema = z.strictObject({ taskId: id })
/** The caller's local day, since the server may be in another timezone. */
export const timerStopSchema = z.strictObject({
  day: calendarDaySchema.optional(),
})
export const issueInputSchema = z.strictObject({
  title,
  description: longText.default(""),
  severity: z.enum(issueSeverities).default("Medium"),
  status: z.enum(issueStatuses).default("Open"),
  assigneeId: id,
  projectId: link.default(null),
  taskId: link.default(null),
})
export const issuePatchSchema = z.strictObject({
  version: z.int().positive(),
  title: title.optional(),
  description: longText.optional(),
  severity: z.enum(issueSeverities).optional(),
  status: z.enum(issueStatuses).optional(),
  assigneeId: id.optional(),
  projectId: link.optional(),
  taskId: link.optional(),
})
export const issueQuerySchema = pageQuerySchema.extend({
  projectId: id.optional(),
  severity: z.enum(issueSeverities).optional(),
  status: z.enum(issueStatuses).optional(),
})
export const testInputSchema = z.strictObject({
  title,
  steps: longText.default(""),
  projectId: link.default(null),
})
export const testPatchSchema = z.strictObject({
  title: title.optional(),
  steps: longText.optional(),
  projectId: link.optional(),
  result: z.enum(testResults).optional(),
})
export const reportQuerySchema = z.strictObject({
  projectId: id.optional(),
  assigneeId: id.optional(),
  /** Used for "overdue"; defaults to the server's UTC day. */
  today: calendarDaySchema.optional(),
})

export type DocumentInput = z.infer<typeof documentInputSchema>
export type DocumentPatch = z.infer<typeof documentPatchSchema>
export type DocumentQuery = z.infer<typeof documentQuerySchema>
export type TimeInput = z.infer<typeof timeInputSchema>
export type TimePatch = z.infer<typeof timePatchSchema>
export type TimeQuery = z.infer<typeof timeQuerySchema>
export type TimerStart = z.infer<typeof timerStartSchema>
export type TimerStop = z.infer<typeof timerStopSchema>
export type IssueInput = z.infer<typeof issueInputSchema>
export type IssuePatch = z.infer<typeof issuePatchSchema>
export type IssueQuery = z.infer<typeof issueQuerySchema>
export type TestInput = z.infer<typeof testInputSchema>
export type TestPatch = z.infer<typeof testPatchSchema>
export type ReportQuery = z.infer<typeof reportQuerySchema>

const owned = { id, workspaceId: id }
const count = z.int().nonnegative()
export const documentSchema = z.object({
  ...owned,
  title: z.string(),
  body: z.string(),
  projectId: link,
  updatedAt: timestampSchema,
  version: z.int().positive(),
})
export const timeEntrySchema = z.object({
  ...owned,
  userId: id,
  taskId: id,
  day: calendarDaySchema,
  minutes: count,
  note: z.string(),
})
export const issueSchema = z.object({
  ...owned,
  title: z.string(),
  description: z.string(),
  severity: z.enum(issueSeverities),
  status: z.enum(issueStatuses),
  assigneeId: id,
  projectId: link,
  taskId: link,
  createdAt: timestampSchema,
  version: z.int().positive(),
})
export const testCaseSchema = z.object({
  ...owned,
  title: z.string(),
  steps: z.string(),
  projectId: link,
  result: z.enum(testResults),
})
export const timerSchema = z.object({
  userId: id,
  workspaceId: id,
  taskId: id,
  startedAt: timestampSchema,
})
/** Null while the caller has no timer running in this workspace. */
export const timerResponseSchema = z.object({ timer: timerSchema.nullable() })
export const reportSchema = z.object({
  total: count,
  completed: count,
  overdue: count,
  minutes: count,
  byStage: z.record(z.enum(taskStages), count),
  openByPriority: z.record(z.enum(taskPriorities), count),
  projects: z.array(
    z.object({ projectId: id, total: count, completed: count, minutes: count })
  ),
  workload: z.array(z.object({ userId: id, open: count })),
})
export const documentPageSchema = pageSchema(documentSchema)
export const timePageSchema = pageSchema(timeEntrySchema)
export const issuePageSchema = pageSchema(issueSchema)
export const testPageSchema = pageSchema(testCaseSchema)

export type DocumentRecord = z.infer<typeof documentSchema>
export type TimeRecord = z.infer<typeof timeEntrySchema>
export type IssueRecord = z.infer<typeof issueSchema>
export type TestRecord = z.infer<typeof testCaseSchema>
export type TimerRecord = z.infer<typeof timerSchema>
export type ReportSummary = z.infer<typeof reportSchema>
