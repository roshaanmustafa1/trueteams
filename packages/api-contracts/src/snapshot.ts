import { z } from "zod"
import { idSchema, timestampSchema } from "@trueteams/validation"
import {
  documentSchema,
  issueSchema,
  testCaseSchema,
  timeEntrySchema,
  timerSchema,
} from "./records.js"
import {
  commentSchema,
  notificationSchema,
  projectSchema,
  subtaskSchema,
  taskAttachmentSchema,
  taskSchema,
  workspaceRoles,
} from "./work.js"

/** Everything the dashboard shows for one workspace, in one response. */
export const snapshotSchema = z.object({
  viewerId: idSchema,
  members: z.array(
    z.object({
      userId: idSchema,
      name: z.string(),
      role: z.enum(workspaceRoles),
      image: z.string().nullable(),
    })
  ),
  projects: z.array(projectSchema),
  tasks: z.array(taskSchema),
  /**
   * When each task in Done was last finished. Left out for one that nobody gave
   * a due date, as it is neither on time nor late.
   */
  finished: z.array(z.object({ taskId: idSchema, at: timestampSchema })),
  subtasks: z.array(subtaskSchema),
  comments: z.array(commentSchema),
  attachments: z.array(taskAttachmentSchema),
  /** Newest first, including the viewer's own. */
  activity: z.array(notificationSchema),
  documents: z.array(documentSchema),
  time: z.array(timeEntrySchema),
  issues: z.array(issueSchema),
  tests: z.array(testCaseSchema),
  /** The viewer's running timer in this workspace. */
  timer: timerSchema.nullable(),
})
export type WorkspaceSnapshot = z.infer<typeof snapshotSchema>
