import { ConflictException } from "@nestjs/common"
import { BACKGROUND_LIMIT } from "@trueteams/api-contracts"
import type {
  ActivityRecord,
  BackgroundRecord,
  CommentRecord,
  MessageRecord,
  ProjectRecord,
  SubtaskRecord,
  TaskAttachmentRecord,
  TaskRecord,
} from "@trueteams/api-contracts"
import {
  fromDay,
  inWorkspace,
  toDay,
  type Database,
  type Transaction,
} from "../database/client.js"
import type { Task as TaskRow } from "../generated/prisma/client.js"
import { MESSAGE_LIMIT, type WorkRepository } from "./repository.js"

type AttachmentColumns = {
  attachmentName: string | null
  attachmentType: string | null
  attachmentSize: number | null
}
function toAttachment(row: AttachmentColumns) {
  return row.attachmentName
    ? {
        name: row.attachmentName,
        type: row.attachmentType!,
        size: row.attachmentSize!,
      }
    : null
}

function toMessage(
  row: AttachmentColumns & {
    id: string
    tenantId: string
    senderId: string
    recipientId: string | null
    projectId: string | null
    body: string
    createdAt: Date
    editedAt: Date | null
  }
): MessageRecord {
  return {
    id: row.id,
    workspaceId: row.tenantId,
    senderId: row.senderId,
    recipientId: row.recipientId,
    projectId: row.projectId,
    text: row.body,
    createdAt: row.createdAt.toISOString(),
    editedAt: row.editedAt?.toISOString() ?? null,
    attachment: toAttachment(row),
  }
}

function toTask(row: TaskRow): TaskRecord {
  return {
    id: row.id,
    workspaceId: row.tenantId,
    projectId: row.projectId,
    assigneeId: row.assigneeId,
    coAssigneeIds: row.coAssigneeIds,
    title: row.title,
    description: row.description,
    start: toDay(row.startDay),
    due: toDay(row.dueDay),
    stage: row.stage,
    priority: row.priority as TaskRecord["priority"],
    labels: row.labels,
    version: row.version,
  }
}
function fromTask({ workspaceId, start, due, ...task }: TaskRecord) {
  return {
    ...task,
    tenantId: workspaceId,
    startDay: fromDay(start),
    dueDay: fromDay(due),
  }
}
/** Writes an existing task only if nobody changed it since it was read. */
async function updateTask(tx: Transaction, task: TaskRecord) {
  const { id, tenantId, ...data } = fromTask(task)
  const { count } = await tx.task.updateMany({
    where: { id, tenantId, version: task.version - 1 },
    data,
  })
  if (!count)
    throw new ConflictException(
      "This task changed since you opened it. Reload and try again."
    )
}
/** Serialises changes to one workspace's board order. */
async function lockBoard(tx: Transaction, workspaceId: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${workspaceId}))`
}

export class PrismaWorkRepository implements WorkRepository {
  constructor(private readonly database: Database) {}

  private in<T>(workspaceId: string, run: (tx: Transaction) => Promise<T>) {
    return inWorkspace(this.database, workspaceId, run)
  }

  async listProjects(workspaceId: string): Promise<ProjectRecord[]> {
    const rows = await this.in(workspaceId, (tx) =>
      tx.project.findMany({
        where: { tenantId: workspaceId },
        orderBy: { seq: "asc" },
      })
    )
    return rows.map((row) => ({
      id: row.id,
      workspaceId: row.tenantId,
      name: row.name,
      description: row.description,
      accent: row.accent as ProjectRecord["accent"],
      image: row.image,
      lists: row.lists,
      listOwners: row.listOwners as Record<string, string>,
      memberIds: row.memberIds,
      archived: row.archived,
    }))
  }
  async saveProject({ id, workspaceId, ...data }: ProjectRecord) {
    await this.in(workspaceId, (tx) =>
      tx.project.upsert({
        where: { id, tenantId: workspaceId },
        create: { id, tenantId: workspaceId, ...data },
        update: data,
      })
    )
  }
  async changeList(
    { id, workspaceId, ...data }: ProjectRecord,
    from: string,
    to: string
  ) {
    await this.in(workspaceId, async (tx) => {
      await tx.project.updateMany({
        where: { id, tenantId: workspaceId },
        data,
      })
      await tx.task.updateMany({
        where: { tenantId: workspaceId, projectId: id, stage: from },
        data: { stage: to, version: { increment: 1 } },
      })
    })
  }
  async deleteProject(workspaceId: string, id: string) {
    await this.in(workspaceId, (tx) =>
      tx.project.deleteMany({ where: { id, tenantId: workspaceId } })
    )
  }

  async listTasks(workspaceId: string) {
    const rows = await this.in(workspaceId, (tx) =>
      tx.task.findMany({
        where: { tenantId: workspaceId },
        orderBy: { position: "asc" },
      })
    )
    return rows.map(toTask)
  }
  async saveTasks(tasks: TaskRecord[]) {
    const workspaceId = tasks[0]?.workspaceId
    if (!workspaceId) return
    await this.in(workspaceId, async (tx) => {
      for (const task of tasks) {
        if (task.version > 1) {
          await updateTask(tx, task)
          continue
        }
        await lockBoard(tx, workspaceId)
        const first = await tx.task.aggregate({
          where: { tenantId: workspaceId },
          _min: { position: true },
        })
        await tx.task.create({
          data: { ...fromTask(task), position: (first._min.position ?? 0) - 1 },
        })
      }
    })
  }
  async placeTask(task: TaskRecord, beforeId?: string) {
    await this.in(task.workspaceId, async (tx) => {
      await lockBoard(tx, task.workspaceId)
      await updateTask(tx, task)
      const rows = await tx.task.findMany({
        where: { tenantId: task.workspaceId, id: { not: task.id } },
        orderBy: { position: "asc" },
        select: { id: true },
      })
      const ids = rows.map((row) => row.id)
      const index = beforeId ? ids.indexOf(beforeId) : -1
      ids.splice(index < 0 ? ids.length : index, 0, task.id)
      await tx.$executeRaw`
        UPDATE tasks SET position = ordered.position
        FROM unnest(${ids}::uuid[]) WITH ORDINALITY AS ordered(id, position)
        WHERE tasks.id = ordered.id`
    })
  }

  async deleteTask(workspaceId: string, id: string) {
    await this.in(workspaceId, async (tx) => {
      // Issues and timers do not cascade; the rest goes with the task.
      await tx.issue.updateMany({
        where: { tenantId: workspaceId, taskId: id },
        data: { taskId: null, version: { increment: 1 } },
      })
      await tx.timer.deleteMany({ where: { workspaceId, taskId: id } })
      await tx.task.deleteMany({ where: { id, tenantId: workspaceId } })
    })
  }

  async listComments(
    workspaceId: string,
    taskId?: string
  ): Promise<CommentRecord[]> {
    const rows = await this.in(workspaceId, (tx) =>
      tx.comment.findMany({
        where: { tenantId: workspaceId, ...(taskId ? { taskId } : {}) },
        orderBy: { seq: "asc" },
      })
    )
    return rows.map((row) => ({
      id: row.id,
      workspaceId: row.tenantId,
      taskId: row.taskId,
      authorId: row.authorId,
      text: row.body,
      createdAt: row.createdAt.toISOString(),
    }))
  }
  async addComment({ workspaceId, text, ...comment }: CommentRecord) {
    await this.in(workspaceId, (tx) =>
      tx.comment.create({
        data: { ...comment, tenantId: workspaceId, body: text },
      })
    )
  }
  async listAttachments(
    workspaceId: string,
    taskId?: string
  ): Promise<TaskAttachmentRecord[]> {
    const rows = await this.in(workspaceId, (tx) =>
      tx.taskAttachment.findMany({
        where: { tenantId: workspaceId, ...(taskId ? { taskId } : {}) },
        orderBy: { seq: "asc" },
        omit: { data: true },
      })
    )
    return rows.map((row) => ({
      id: row.id,
      workspaceId,
      taskId: row.taskId,
      name: row.name,
      type: row.type,
      size: row.size,
      createdAt: row.createdAt.toISOString(),
    }))
  }
  async addAttachment(
    { workspaceId, ...record }: TaskAttachmentRecord,
    data: Buffer
  ) {
    await this.in(workspaceId, (tx) =>
      tx.taskAttachment.create({
        data: {
          ...record,
          tenantId: workspaceId,
          data: new Uint8Array(data),
        },
      })
    )
  }
  async readAttachment(workspaceId: string, id: string) {
    const row = await this.in(workspaceId, (tx) =>
      tx.taskAttachment.findFirst({ where: { id, tenantId: workspaceId } })
    )
    return row?.data
  }
  async deleteAttachment(workspaceId: string, id: string) {
    await this.in(workspaceId, (tx) =>
      tx.taskAttachment.deleteMany({ where: { id, tenantId: workspaceId } })
    )
  }
  async listSubtasks(
    workspaceId: string,
    taskId?: string
  ): Promise<SubtaskRecord[]> {
    const rows = await this.in(workspaceId, (tx) =>
      tx.subtask.findMany({
        where: { tenantId: workspaceId, ...(taskId ? { taskId } : {}) },
        orderBy: { seq: "asc" },
      })
    )
    return rows.map((row) => ({
      id: row.id,
      workspaceId: row.tenantId,
      taskId: row.taskId,
      title: row.title,
      done: row.done,
    }))
  }
  async saveSubtask({ id, workspaceId, ...data }: SubtaskRecord) {
    await this.in(workspaceId, (tx) =>
      tx.subtask.upsert({
        where: { id, tenantId: workspaceId },
        create: { id, tenantId: workspaceId, ...data },
        update: data,
      })
    )
  }
  async deleteSubtask(workspaceId: string, id: string) {
    await this.in(workspaceId, (tx) =>
      tx.subtask.deleteMany({ where: { id, tenantId: workspaceId } })
    )
  }

  async listActivity(
    workspaceId: string,
    limit?: number
  ): Promise<ActivityRecord[]> {
    const rows = await this.in(workspaceId, (tx) =>
      tx.activity.findMany({
        where: { tenantId: workspaceId },
        orderBy: { seq: "desc" },
        ...(limit !== undefined && { take: limit }),
      })
    )
    return rows.map((row) => ({
      id: row.id,
      workspaceId: row.tenantId,
      taskId: row.taskId,
      actorId: row.actorId,
      action: row.action as ActivityRecord["action"],
      createdAt: row.createdAt.toISOString(),
      ...(row.toStage && { toStage: row.toStage }),
      ...(row.toDue && { toDue: row.toDue.toISOString().slice(0, 10) }),
    }))
  }
  async listFinished(workspaceId: string) {
    const rows = await this.in(
      workspaceId,
      (tx) => tx.$queryRaw<{ taskId: string; at: Date }[]>`
        SELECT a.task_id AS "taskId",
          max(a.created_at) FILTER (
            WHERE a.action = 'completed'
              OR (a.action = 'created' AND a.to_stage = 'Done')
          ) AS at
        FROM activities a
        JOIN tasks t ON t.tenant_id = a.tenant_id AND t.id = a.task_id
        WHERE a.tenant_id = ${workspaceId}::uuid AND t.stage = 'Done'
        GROUP BY a.task_id
        -- A new task that recorded its list but no date was dated by the app.
        HAVING (
            bool_or(a.to_due IS NOT NULL)
            OR NOT bool_or(a.action = 'created' AND a.to_stage IS NOT NULL)
          )
          AND bool_or(
            a.action = 'completed'
            OR (a.action = 'created' AND a.to_stage = 'Done')
          )`
    )
    return rows.map((row) => ({ taskId: row.taskId, at: row.at.toISOString() }))
  }
  async addActivity(entries: ActivityRecord[]) {
    const workspaceId = entries[0]?.workspaceId
    if (!workspaceId) return
    await this.in(workspaceId, (tx) =>
      tx.activity.createMany({
        data: entries.map(
          ({ workspaceId: tenantId, fromDue, toDue, ...entry }) => ({
            ...entry,
            tenantId,
            fromDue: fromDue ? new Date(fromDue) : null,
            toDue: toDue ? new Date(toDue) : null,
          })
        ),
      })
    )
  }
  async readActivityIds(workspaceId: string, userId: string, ids?: string[]) {
    if (ids?.length === 0) return new Set<string>()
    const rows = await this.in(workspaceId, (tx) =>
      tx.activityRead.findMany({
        where: {
          tenantId: workspaceId,
          userId,
          ...(ids && { activityId: { in: ids } }),
        },
        select: { activityId: true },
      })
    )
    return new Set(rows.map((row) => row.activityId))
  }
  async setActivityRead(
    workspaceId: string,
    userId: string,
    ids: string[],
    read: boolean
  ) {
    await this.in(workspaceId, async (tx) => {
      if (read)
        await tx.activityRead.createMany({
          data: ids.map((activityId) => ({
            tenantId: workspaceId,
            userId,
            activityId,
          })),
          skipDuplicates: true,
        })
      else
        await tx.activityRead.deleteMany({
          where: { tenantId: workspaceId, userId, activityId: { in: ids } },
        })
    })
  }

  async listMessages(
    workspaceId: string,
    userId: string,
    partnerId?: string,
    projectId?: string
  ): Promise<MessageRecord[]> {
    const rows = await this.in(workspaceId, (tx) =>
      tx.message.findMany({
        where: {
          tenantId: workspaceId,
          ...(partnerId
            ? {
                OR: [
                  { senderId: userId, recipientId: partnerId },
                  { senderId: partnerId, recipientId: userId },
                ],
              }
            : { recipientId: null, projectId: projectId ?? null }),
        },
        orderBy: { seq: "desc" },
        take: MESSAGE_LIMIT,
        omit: { attachmentData: true },
      })
    )
    return rows.reverse().map(toMessage)
  }
  async listRecentMessages(
    workspaceId: string,
    userId: string
  ): Promise<MessageRecord[]> {
    // Row-level security already binds the workspace; the filter is explicit.
    type Row = Omit<MessageRecord, "workspaceId" | "attachment"> &
      AttachmentColumns
    const rows = await this.in(
      workspaceId,
      (tx) => tx.$queryRaw<Row[]>`
        SELECT DISTINCT ON (project_id, partner)
          id, sender_id AS "senderId", recipient_id AS "recipientId",
          project_id AS "projectId", body AS text, created_at AS "createdAt",
          edited_at AS "editedAt",
          attachment_name AS "attachmentName",
          attachment_type AS "attachmentType",
          attachment_size AS "attachmentSize"
        FROM (
          SELECT *, CASE
            WHEN recipient_id IS NULL THEN NULL
            WHEN sender_id = ${userId}::uuid THEN recipient_id
            ELSE sender_id
          END AS partner
          FROM messages
          WHERE tenant_id = ${workspaceId}::uuid AND (
            recipient_id IS NULL
            OR sender_id = ${userId}::uuid
            OR recipient_id = ${userId}::uuid
          )
        ) visible
        ORDER BY project_id, partner, seq DESC`
    )
    return rows.map(
      ({ attachmentName, attachmentType, attachmentSize, ...row }) => ({
        ...row,
        workspaceId,
        createdAt: new Date(row.createdAt).toISOString(),
        editedAt: row.editedAt && new Date(row.editedAt).toISOString(),
        attachment: toAttachment({
          attachmentName,
          attachmentType,
          attachmentSize,
        }),
      })
    )
  }
  async addMessage(
    { workspaceId, text, attachment, ...message }: MessageRecord,
    data?: Buffer
  ) {
    await this.in(workspaceId, (tx) =>
      tx.message.create({
        data: {
          ...message,
          tenantId: workspaceId,
          body: text,
          ...(attachment && data
            ? {
                attachmentName: attachment.name,
                attachmentType: attachment.type,
                attachmentSize: attachment.size,
                attachmentData: new Uint8Array(data),
              }
            : {}),
        },
      })
    )
  }
  async editMessage(
    workspaceId: string,
    senderId: string,
    messageId: string,
    { text, editedAt }: { text: string; editedAt: string }
  ) {
    const [row] = await this.in(workspaceId, (tx) =>
      tx.message.updateManyAndReturn({
        where: { id: messageId, tenantId: workspaceId, senderId },
        data: { body: text, editedAt },
        omit: { attachmentData: true },
      })
    )
    return row && toMessage(row)
  }
  async deleteMessage(
    workspaceId: string,
    senderId: string,
    messageId: string
  ) {
    const { count } = await this.in(workspaceId, (tx) =>
      tx.message.deleteMany({
        where: { id: messageId, tenantId: workspaceId, senderId },
      })
    )
    return count > 0
  }
  async getAttachment(workspaceId: string, userId: string, messageId: string) {
    // The id comes from the URL; a malformed one is simply not found.
    if (!/^[0-9a-f-]{36}$/i.test(messageId)) return undefined
    const row = await this.in(workspaceId, (tx) =>
      tx.message.findFirst({
        where: {
          id: messageId,
          tenantId: workspaceId,
          OR: [
            { recipientId: null },
            { senderId: userId },
            { recipientId: userId },
          ],
        },
      })
    )
    return row?.attachmentData
      ? {
          name: row.attachmentName!,
          type: row.attachmentType!,
          data: row.attachmentData,
        }
      : undefined
  }

  async saveChatState(
    workspaceId: string,
    userId: string,
    chat: string,
    state: { seenAt?: string; typingAt?: string | null }
  ) {
    const key = { tenantId: workspaceId, userId, chat }
    await this.in(workspaceId, (tx) =>
      tx.chatState.upsert({
        where: { tenantId_userId_chat: key },
        create: { ...key, ...state },
        update: state,
      })
    )
  }
  async listChatStates(workspaceId: string, chat: string, userId?: string) {
    const rows = await this.in(workspaceId, (tx) =>
      tx.chatState.findMany({
        where: { tenantId: workspaceId, chat, ...(userId ? { userId } : {}) },
      })
    )
    return rows.map((row) => ({
      userId: row.userId,
      seenAt: row.seenAt?.toISOString() ?? null,
      typingAt: row.typingAt?.toISOString() ?? null,
    }))
  }

  // Not tenant-scoped, so every query names the person.
  async listBackgrounds(userId: string): Promise<BackgroundRecord[]> {
    const rows = await this.database.background.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      omit: { data: true },
    })
    return rows.map((row) => ({
      id: row.id,
      type: row.type as BackgroundRecord["type"],
      size: row.size,
      createdAt: row.createdAt.toISOString(),
    }))
  }
  async addBackground(userId: string, record: BackgroundRecord, data: Buffer) {
    return this.database.$transaction(async (tx) => {
      // Two uploads at once must not both take the last place.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"backgrounds:" + userId}))`
      if (
        (await tx.background.count({ where: { userId } })) >= BACKGROUND_LIMIT
      )
        return false
      await tx.background.create({
        data: { ...record, userId, data: new Uint8Array(data) },
      })
      return true
    })
  }
  async readBackground(userId: string, id: string) {
    const row = await this.database.background.findFirst({
      where: { id, userId },
    })
    return row ? { type: row.type, data: row.data } : undefined
  }
  async deleteBackground(userId: string, id: string) {
    const { count } = await this.database.background.deleteMany({
      where: { id, userId },
    })
    return count > 0
  }
  async purge(workspaceId: string) {
    // Deleting the workspace already cascades; this covers a direct call.
    await this.in(workspaceId, async (tx) => {
      const where = { tenantId: workspaceId }
      await tx.message.deleteMany({ where })
      await tx.chatState.deleteMany({ where })
      await tx.issue.deleteMany({ where })
      await tx.testCase.deleteMany({ where })
      await tx.document.deleteMany({ where })
      await tx.task.deleteMany({ where })
      await tx.project.deleteMany({ where })
    })
  }
}
