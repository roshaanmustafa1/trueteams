import { randomUUID } from "node:crypto"
import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common"
import type {
  AttachmentInput,
  CommentInput,
  CommentRecord,
  SubtaskInput,
  SubtaskPatch,
  SubtaskRecord,
  TaskAttachmentRecord,
} from "@trueteams/api-contracts"
import { defined } from "../common/patch.js"
import { fileType, readUpload } from "../common/uploads.js"
import { WORK_REPOSITORY, type WorkRepository } from "./repository.js"
import type { Scope } from "./scope.js"
import { WorkAccess } from "./work-access.js"

/** What hangs off a task: comments, subtasks and files. */
@Injectable()
export class TaskDetailsService {
  constructor(
    @Inject(WORK_REPOSITORY) private readonly repository: WorkRepository,
    @Inject(WorkAccess) private readonly access: WorkAccess
  ) {}

  async listComments(workspaceId: string, taskId: string) {
    await this.access.getTask(workspaceId, taskId)
    return this.repository.listComments(workspaceId, taskId)
  }
  async addComment(scope: Scope, taskId: string, { text }: CommentInput) {
    await this.access.getTask(scope.workspaceId, taskId)
    const comment: CommentRecord = {
      id: randomUUID(),
      workspaceId: scope.workspaceId,
      taskId,
      authorId: scope.userId,
      text,
      createdAt: new Date().toISOString(),
    }
    await this.repository.addComment(comment)
    await this.access.record(scope, [taskId], "commented")
    return comment
  }
  async listSubtasks(workspaceId: string, taskId: string) {
    await this.access.getTask(workspaceId, taskId)
    return this.repository.listSubtasks(workspaceId, taskId)
  }
  async addSubtask(scope: Scope, taskId: string, { title }: SubtaskInput) {
    const existing = await this.listSubtasks(scope.workspaceId, taskId)
    if (existing.length >= 100)
      throw new BadRequestException("A task can have up to 100 subtasks.")
    const subtask: SubtaskRecord = {
      id: randomUUID(),
      workspaceId: scope.workspaceId,
      taskId,
      title,
      done: false,
    }
    await this.repository.saveSubtask(subtask)
    return subtask
  }
  async updateSubtask(
    workspaceId: string,
    taskId: string,
    id: string,
    patch: SubtaskPatch
  ) {
    const subtask = await this.requireSubtask(workspaceId, taskId, id)
    const next: SubtaskRecord = { ...subtask, ...defined(patch) }
    await this.repository.saveSubtask(next)
    return next
  }
  async deleteSubtask(workspaceId: string, taskId: string, id: string) {
    await this.requireSubtask(workspaceId, taskId, id)
    await this.repository.deleteSubtask(workspaceId, id)
  }

  async addAttachment(
    scope: Scope,
    taskId: string,
    { name, data }: AttachmentInput
  ) {
    await this.access.getTask(scope.workspaceId, taskId)
    const existing = await this.repository.listAttachments(
      scope.workspaceId,
      taskId
    )
    if (existing.length >= 10)
      throw new BadRequestException("A task can have up to 10 files.")
    const bytes = readUpload(data)
    const record: TaskAttachmentRecord = {
      id: randomUUID(),
      workspaceId: scope.workspaceId,
      taskId,
      name,
      type: fileType(bytes),
      size: bytes.length,
      createdAt: new Date().toISOString(),
    }
    await this.repository.addAttachment(record, bytes)
    return record
  }
  async getTaskFile(workspaceId: string, taskId: string, id: string) {
    const record = await this.requireAttachment(workspaceId, taskId, id)
    const data = await this.repository.readAttachment(workspaceId, id)
    if (!data) throw new NotFoundException("This file no longer exists.")
    return { name: record.name, type: record.type, data }
  }
  async deleteAttachment(workspaceId: string, taskId: string, id: string) {
    await this.requireAttachment(workspaceId, taskId, id)
    await this.repository.deleteAttachment(workspaceId, id)
  }
  private async requireAttachment(
    workspaceId: string,
    taskId: string,
    id: string
  ) {
    await this.access.getTask(workspaceId, taskId)
    const record = (
      await this.repository.listAttachments(workspaceId, taskId)
    ).find((a) => a.id === id)
    if (!record) throw new NotFoundException("This file no longer exists.")
    return record
  }

  private async requireSubtask(
    workspaceId: string,
    taskId: string,
    id: string
  ) {
    const subtask = (
      await this.repository.listSubtasks(workspaceId, taskId)
    ).find((s) => s.id === id)
    if (!subtask) throw new NotFoundException("This subtask no longer exists.")
    return subtask
  }
}
