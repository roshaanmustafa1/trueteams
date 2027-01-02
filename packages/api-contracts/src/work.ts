import { z } from "zod"
import {
  calendarDaySchema,
  idSchema as id,
  nonEmptyStringSchema,
  textSchema,
  timestampSchema,
} from "@trueteams/validation"

/** Request and response shapes of /api/v1. */
export const taskStages = ["To do", "In progress", "In review", "Done"] as const
export const taskPriorities = ["High", "Medium", "Low"] as const
export const projectAccents = ["success", "info", "warning"] as const
export const workspaceRoles = ["owner", "admin", "member"] as const
export type WorkspaceRole = (typeof workspaceRoles)[number]

/** A default column or one of the project's own lists; the server checks which. */
const stage = nonEmptyStringSchema.max(40)
export const projectListSchema = z.strictObject({ name: stage })
const priority = z.enum(taskPriorities)
const labels = z
  .array(nonEmptyStringSchema.max(60))
  .max(20)
  .refine((list) => list.join(", ").length <= 180, "Labels are too long")

/** A small square picture kept inline. Never an address: that could track who
 *  views it. */
export const PROJECT_IMAGE_LENGTH = 60_000
const projectImage = z
  .string()
  .max(PROJECT_IMAGE_LENGTH, "This picture is too large.")
  .regex(
    /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/,
    "That picture is not valid."
  )
  .nullable()

export const projectInputSchema = z.strictObject({
  name: nonEmptyStringSchema.max(60),
  description: textSchema.trim().max(500).default(""),
  accent: z.enum(projectAccents).default("info"),
  image: projectImage.default(null),
  memberIds: z.array(id).max(200).default([]),
})
export const projectPatchSchema = z.strictObject({
  name: nonEmptyStringSchema.max(60).optional(),
  description: textSchema.trim().max(500).optional(),
  accent: z.enum(projectAccents).optional(),
  /** Null takes the picture away. */
  image: projectImage.optional(),
  archived: z.boolean().optional(),
  memberIds: z.array(id).max(200).optional(),
})
export const taskInputSchema = z.strictObject({
  title: nonEmptyStringSchema.max(120),
  projectId: id,
  assigneeId: id,
  coAssigneeIds: z.array(id).max(50).default([]),
  due: calendarDaySchema,
  /** The person picked no due date; the app filled one in. */
  dueDefaulted: z.boolean().optional(),
  start: calendarDaySchema.optional(),
  stage: stage.default("To do"),
  priority: priority.default("Medium"),
  labels: labels.default([]),
  description: textSchema.trim().max(10000).default(""),
})
export const taskPatchSchema = z.strictObject({
  /** The version the client last read; a stale one is rejected. */
  version: z.int().positive(),
  title: nonEmptyStringSchema.max(120).optional(),
  projectId: id.optional(),
  assigneeId: id.optional(),
  coAssigneeIds: z.array(id).max(50).optional(),
  due: calendarDaySchema.optional(),
  start: calendarDaySchema.optional(),
  stage: stage.optional(),
  priority: priority.optional(),
  labels: labels.optional(),
  description: textSchema.trim().max(10000).optional(),
})
export const taskMoveSchema = z.strictObject({
  stage,
  /** Place before this task; omit to move to the end of the column. */
  beforeId: id.optional(),
})
export const taskBulkSchema = z.strictObject({
  ids: z.array(id).min(1).max(100),
  stage: stage.optional(),
  assigneeId: id.optional(),
  priority: priority.optional(),
})
export const pageQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
})
export const taskQuerySchema = pageQuerySchema.extend({
  projectId: id.optional(),
  assigneeId: id.optional(),
  stage: stage.optional(),
  priority: priority.optional(),
  query: textSchema.trim().max(120).optional(),
})

export const projectListRenameSchema = projectListSchema.extend({
  newName: projectListSchema.shape.name,
})

export type ProjectListInput = z.infer<typeof projectListSchema>
export type ProjectListRename = z.infer<typeof projectListRenameSchema>
export type ProjectInput = z.infer<typeof projectInputSchema>
export type ProjectPatch = z.infer<typeof projectPatchSchema>
export type TaskInput = z.infer<typeof taskInputSchema>
export type TaskPatch = z.infer<typeof taskPatchSchema>
export type TaskMove = z.infer<typeof taskMoveSchema>
export type TaskBulk = z.infer<typeof taskBulkSchema>
export type TaskQuery = z.infer<typeof taskQuerySchema>

/**
 * Responses. Unknown fields are dropped, so a newer server may add one
 * without breaking an older client.
 */
const owned = { id, workspaceId: id }
export const projectSchema = z.object({
  ...owned,
  name: z.string(),
  description: z.string(),
  accent: z.enum(projectAccents),
  image: z.string().nullable(),
  archived: z.boolean(),
  memberIds: z.array(id),
  /** Its own board columns, after the default ones. */
  lists: z.array(z.string()),
  /** Who made each of those lists: its name to a member id. */
  listOwners: z.record(z.string(), id),
})
export const taskSchema = z.object({
  ...owned,
  projectId: id,
  assigneeId: id,
  coAssigneeIds: z.array(id),
  title: z.string(),
  description: z.string(),
  start: calendarDaySchema,
  due: calendarDaySchema,
  stage: z.string(),
  priority,
  labels: z.array(z.string()),
  version: z.int().positive(),
})
/** One page of a filtered list; total counts every match. */
export const pageSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    page: z.int().positive(),
    pageSize: z.int().positive(),
    total: z.int().nonnegative(),
  })
export const taskPageSchema = pageSchema(taskSchema)

export type ProjectRecord = z.infer<typeof projectSchema>
export type TaskRecord = z.infer<typeof taskSchema>
export type Page<T> = {
  items: T[]
  page: number
  pageSize: number
  total: number
}

export const commentInputSchema = z.strictObject({
  text: nonEmptyStringSchema.max(4000),
})
export const subtaskInputSchema = z.strictObject({
  title: nonEmptyStringSchema.max(120),
})
export const subtaskPatchSchema = z.strictObject({
  title: nonEmptyStringSchema.max(120).optional(),
  done: z.boolean().optional(),
})
export const readSchema = z.strictObject({ read: z.boolean() })
export const activityActions = [
  "created",
  "updated",
  "completed",
  "reopened",
  "commented",
] as const

export type CommentInput = z.infer<typeof commentInputSchema>
export type SubtaskInput = z.infer<typeof subtaskInputSchema>
export type SubtaskPatch = z.infer<typeof subtaskPatchSchema>
export const commentSchema = z.object({
  ...owned,
  taskId: id,
  authorId: id,
  text: z.string(),
  createdAt: timestampSchema,
})
export const subtaskSchema = z.object({
  ...owned,
  taskId: id,
  title: z.string(),
  done: z.boolean(),
})
export const activitySchema = z.object({
  ...owned,
  taskId: id,
  actorId: id,
  action: z.enum(activityActions),
  createdAt: timestampSchema,
  /** Kept when a change moved a task between lists or changed its due date. */
  fromStage: z.string().exactOptional(),
  toStage: z.string().exactOptional(),
  fromDue: calendarDaySchema.exactOptional(),
  toDue: calendarDaySchema.exactOptional(),
})
/** Activity by someone else, with the caller's own read state. */
export const notificationSchema = activitySchema.extend({ read: z.boolean() })
export const notificationPageSchema = pageSchema(notificationSchema)

export type CommentRecord = z.infer<typeof commentSchema>
export type SubtaskRecord = z.infer<typeof subtaskSchema>
export type ActivityRecord = z.infer<typeof activitySchema>
export type NotificationRecord = z.infer<typeof notificationSchema>

/** What an upload may be served as; anything but a known image is just bytes. */
export const fileTypes = [
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "application/octet-stream",
] as const
export type FileType = (typeof fileTypes)[number]
const fileInfo = {
  name: z.string(),
  type: z.string(),
  size: z.int().nonnegative(),
}
export const ATTACHMENT_BYTES = 2 * 1024 * 1024
export const attachmentSchema = z.strictObject({
  name: nonEmptyStringSchema.max(200),
  /** The file, base64. The server decides its type. */
  data: z
    .base64()
    .min(4)
    .max(Math.ceil(ATTACHMENT_BYTES / 3) * 4),
})

/** Neither: the whole team. `to`: a private message. `projectId`: its channel. */
export const messageInputSchema = z
  .strictObject({
    to: id.optional(),
    projectId: id.optional(),
    text: textSchema.trim().max(4000).default(""),
    attachment: attachmentSchema.optional(),
  })
  .refine((m) => !(m.to && m.projectId), "Choose a person or a project.")
  .refine((m) => m.text || m.attachment, "Write a message or attach a file.")
/** Only its sender may change a message, and only its words. */
export const messagePatchSchema = z.strictObject({
  text: nonEmptyStringSchema.max(4000),
})
export type MessagePatch = z.infer<typeof messagePatchSchema>
export const messageQuerySchema = z
  .strictObject({ with: id.optional(), project: id.optional() })
  .refine((q) => !(q.with && q.project), "Choose a person or a project.")
/** A heartbeat; with a chat open, also how far it is read and typing. */
export const chatStatusSchema = z.strictObject({
  chat: z
    .strictObject({ to: id.optional(), projectId: id.optional() })
    .refine((c) => !(c.to && c.projectId), "Choose a person or a project.")
    .optional(),
  typing: z.boolean().default(false),
  /** The time of the newest message on screen. */
  readAt: timestampSchema.optional(),
})
export type ChatStatusInput = z.infer<typeof chatStatusSchema>
export const chatStatusResponseSchema = z.object({
  /** Members who have ever been active, by id. */
  presence: z.record(
    id,
    z.object({ online: z.boolean(), lastActiveAt: timestampSchema })
  ),
  /** Who else is typing in the open chat. */
  typing: z.array(id),
  /** How far the other person has read a private chat. */
  readAt: timestampSchema.nullable(),
})
export type ChatStatus = z.infer<typeof chatStatusResponseSchema>
export type AttachmentInput = z.infer<typeof attachmentSchema>
/** A file kept with a task; its bytes are fetched separately. */
export const taskAttachmentSchema = z.object({
  ...owned,
  taskId: id,
  ...fileInfo,
  createdAt: timestampSchema,
})
export type TaskAttachmentRecord = z.infer<typeof taskAttachmentSchema>

/** Pictures one person can keep for the background of the app. */
export const BACKGROUND_LIMIT = 3
/** Already made smaller and converted by the app. */
export const BACKGROUND_BYTES = 512 * 1024
export const backgroundInputSchema = z.strictObject({
  /** The picture, base64: WebP, or JPEG from browsers that cannot write it. */
  data: z
    .base64()
    .min(4)
    .max(Math.ceil(BACKGROUND_BYTES / 3) * 4),
})
export type BackgroundInput = z.infer<typeof backgroundInputSchema>
/** Its bytes are fetched separately. */
export const backgroundSchema = z.object({
  id,
  type: z.enum(["image/webp", "image/jpeg"]),
  size: z.int().nonnegative(),
  createdAt: timestampSchema,
})
export type BackgroundRecord = z.infer<typeof backgroundSchema>
export type MessageInput = z.infer<typeof messageInputSchema>
export type MessageQuery = z.infer<typeof messageQuerySchema>
export const messageSchema = z.object({
  ...owned,
  senderId: id,
  recipientId: id.nullable(),
  projectId: id.nullable(),
  text: z.string(),
  createdAt: timestampSchema,
  /** When its sender last changed it. */
  editedAt: timestampSchema.nullable(),
  /** Its bytes are fetched separately. */
  attachment: z.object(fileInfo).nullable(),
})
export type MessageRecord = z.infer<typeof messageSchema>
