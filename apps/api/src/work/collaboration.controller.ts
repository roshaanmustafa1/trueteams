import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  SerializeOptions,
  StreamableFile,
  UseGuards,
} from "@nestjs/common"
import {
  attachmentSchema,
  chatStatusResponseSchema,
  chatStatusSchema,
  commentInputSchema,
  commentSchema,
  messageInputSchema,
  messagePatchSchema,
  messageQuerySchema,
  messageSchema,
  notificationPageSchema,
  notificationSchema,
  pageQuerySchema,
  readSchema,
  subtaskInputSchema,
  subtaskPatchSchema,
  subtaskSchema,
  taskAttachmentSchema,
  type AttachmentInput,
  type ChatStatusInput,
  type CommentInput,
  type MessageInput,
  type MessagePatch,
  type MessageQuery,
  type SubtaskInput,
  type SubtaskPatch,
} from "@trueteams/api-contracts"
import { Allow, WorkspaceGuard, WorkspaceScope } from "../common/guards.js"
import { validId, ZodPipe } from "../common/http.js"
import { ChatService } from "./chat.service.js"
import { NotificationsService } from "./notifications.service.js"
import type { Scope } from "./scope.js"
import { TaskDetailsService } from "./task-details.service.js"

@Controller("api/v1/workspaces/:workspaceId")
@UseGuards(WorkspaceGuard)
export class CollaborationController {
  constructor(
    @Inject(ChatService) private readonly chat: ChatService,
    @Inject(TaskDetailsService) private readonly details: TaskDetailsService,
    @Inject(NotificationsService)
    private readonly notifications: NotificationsService
  ) {}

  // A private conversation is only ever read as one of its two people.
  @Get("messages")
  @Allow("read")
  @SerializeOptions({ schema: messageSchema })
  listMessages(
    @WorkspaceScope() scope: Scope,
    @Query(new ZodPipe(messageQuerySchema)) query: MessageQuery
  ) {
    return this.chat.listMessages(scope, query.with, query.project)
  }
  @Get("messages/recent")
  @Allow("read")
  @SerializeOptions({ schema: messageSchema })
  listRecentMessages(@WorkspaceScope() scope: Scope) {
    return this.chat.listRecentMessages(scope)
  }
  @Post("messages")
  @Allow("write")
  @SerializeOptions({ schema: messageSchema })
  sendMessage(
    @WorkspaceScope() scope: Scope,
    @Body(new ZodPipe(messageInputSchema)) input: MessageInput
  ) {
    return this.chat.sendMessage(scope, input)
  }
  @Patch("messages/:id")
  @Allow("write")
  @SerializeOptions({ schema: messageSchema })
  editMessage(
    @WorkspaceScope() scope: Scope,
    @Param("id", validId) id: string,
    @Body(new ZodPipe(messagePatchSchema)) patch: MessagePatch
  ) {
    return this.chat.editMessage(scope, id, patch)
  }
  @Delete("messages/:id")
  @Allow("write")
  @HttpCode(204)
  deleteMessage(
    @WorkspaceScope() scope: Scope,
    @Param("id", validId) id: string
  ) {
    return this.chat.deleteMessage(scope, id)
  }
  @Post("messages/status")
  @Allow("read")
  @HttpCode(200)
  @SerializeOptions({ schema: chatStatusResponseSchema })
  chatStatus(
    @WorkspaceScope() scope: Scope,
    @Body(new ZodPipe(chatStatusSchema)) input: ChatStatusInput
  ) {
    return this.chat.chatStatus(scope, input)
  }
  @Get("messages/:id/attachment")
  @Allow("read")
  async attachment(
    @WorkspaceScope() scope: Scope,
    @Param("id", validId) id: string
  ) {
    const file = await this.chat.getAttachment(scope, id)
    // Always a download: nothing uploaded is ever run as a page.
    return new StreamableFile(file.data, {
      type: file.type,
      disposition:
        "attachment; filename*=UTF-8''" + encodeURIComponent(file.name),
    })
  }
  @Get("tasks/:taskId/comments")
  @Allow("read")
  @SerializeOptions({ schema: commentSchema })
  listComments(
    @WorkspaceScope() scope: Scope,
    @Param("taskId", validId) taskId: string
  ) {
    return this.details.listComments(scope.workspaceId, taskId)
  }
  @Post("tasks/:taskId/comments")
  @Allow("write")
  @SerializeOptions({ schema: commentSchema })
  addComment(
    @WorkspaceScope() scope: Scope,
    @Param("taskId", validId) taskId: string,
    @Body(new ZodPipe(commentInputSchema)) input: CommentInput
  ) {
    return this.details.addComment(scope, taskId, input)
  }
  @Post("tasks/:taskId/attachments")
  @Allow("write")
  @SerializeOptions({ schema: taskAttachmentSchema })
  addAttachment(
    @WorkspaceScope() scope: Scope,
    @Param("taskId", validId) taskId: string,
    @Body(new ZodPipe(attachmentSchema)) input: AttachmentInput
  ) {
    return this.details.addAttachment(scope, taskId, input)
  }
  @Get("tasks/:taskId/attachments/:id")
  @Allow("read")
  async taskFile(
    @WorkspaceScope() scope: Scope,
    @Param("taskId", validId) taskId: string,
    @Param("id", validId) id: string
  ) {
    const file = await this.details.getTaskFile(scope.workspaceId, taskId, id)
    return new StreamableFile(file.data, {
      type: file.type,
      disposition:
        "attachment; filename*=UTF-8''" + encodeURIComponent(file.name),
    })
  }
  @Delete("tasks/:taskId/attachments/:id")
  @Allow("write")
  @HttpCode(204)
  deleteAttachment(
    @WorkspaceScope() scope: Scope,
    @Param("taskId", validId) taskId: string,
    @Param("id", validId) id: string
  ) {
    return this.details.deleteAttachment(scope.workspaceId, taskId, id)
  }
  @Get("tasks/:taskId/subtasks")
  @Allow("read")
  @SerializeOptions({ schema: subtaskSchema })
  listSubtasks(
    @WorkspaceScope() scope: Scope,
    @Param("taskId", validId) taskId: string
  ) {
    return this.details.listSubtasks(scope.workspaceId, taskId)
  }
  @Post("tasks/:taskId/subtasks")
  @Allow("write")
  @SerializeOptions({ schema: subtaskSchema })
  addSubtask(
    @WorkspaceScope() scope: Scope,
    @Param("taskId", validId) taskId: string,
    @Body(new ZodPipe(subtaskInputSchema)) input: SubtaskInput
  ) {
    return this.details.addSubtask(scope, taskId, input)
  }
  @Patch("tasks/:taskId/subtasks/:id")
  @Allow("write")
  @SerializeOptions({ schema: subtaskSchema })
  updateSubtask(
    @WorkspaceScope() scope: Scope,
    @Param("taskId", validId) taskId: string,
    @Param("id", validId) id: string,
    @Body(new ZodPipe(subtaskPatchSchema)) patch: SubtaskPatch
  ) {
    return this.details.updateSubtask(scope.workspaceId, taskId, id, patch)
  }
  @Delete("tasks/:taskId/subtasks/:id")
  @Allow("write")
  @HttpCode(204)
  deleteSubtask(
    @WorkspaceScope() scope: Scope,
    @Param("taskId", validId) taskId: string,
    @Param("id", validId) id: string
  ) {
    return this.details.deleteSubtask(scope.workspaceId, taskId, id)
  }

  // Read state is the caller's own.
  @Get("notifications")
  @Allow("read")
  @SerializeOptions({ schema: notificationPageSchema })
  listNotifications(
    @WorkspaceScope() scope: Scope,
    @Query(new ZodPipe(pageQuerySchema))
    query: { page: number; pageSize: number }
  ) {
    return this.notifications.listNotifications(scope, query)
  }
  @Post("notifications/read-all")
  @Allow("read")
  @HttpCode(204)
  readAll(@WorkspaceScope() scope: Scope) {
    return this.notifications.readAll(scope)
  }
  @Patch("notifications/:id")
  @Allow("read")
  @SerializeOptions({ schema: notificationSchema })
  setRead(
    @WorkspaceScope() scope: Scope,
    @Param("id", validId) id: string,
    @Body(new ZodPipe(readSchema)) body: { read: boolean }
  ) {
    return this.notifications.setRead(scope, id, body.read)
  }
}
