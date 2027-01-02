import { randomUUID } from "node:crypto"
import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common"
import type {
  ChatStatus,
  ChatStatusInput,
  MessageInput,
  MessagePatch,
  MessageRecord,
} from "@trueteams/api-contracts"
import { fileType, readUpload } from "../common/uploads.js"
import { WORK_REPOSITORY, type WorkRepository } from "./repository.js"
import type { Scope } from "./scope.js"
import { WorkAccess } from "./work-access.js"

/** Clients report every 20 seconds; a background tab may manage one a minute. */
const ONLINE_MS = 90_000
const TYPING_MS = 8_000

/** Messages between members, and who is online, typing or has read them. */
@Injectable()
export class ChatService {
  constructor(
    @Inject(WORK_REPOSITORY) private readonly repository: WorkRepository,
    @Inject(WorkAccess) private readonly access: WorkAccess
  ) {}

  async listMessages(scope: Scope, partnerId?: string, projectId?: string) {
    if (projectId)
      await this.access.requireProject(scope.workspaceId, projectId)
    return this.repository.listMessages(
      scope.workspaceId,
      scope.userId,
      partnerId,
      projectId
    )
  }
  listRecentMessages(scope: Scope) {
    return this.repository.listRecentMessages(scope.workspaceId, scope.userId)
  }
  async getAttachment(scope: Scope, messageId: string) {
    const file = await this.repository.getAttachment(
      scope.workspaceId,
      scope.userId,
      messageId
    )
    if (!file) throw new NotFoundException("This file no longer exists.")
    return file
  }
  async sendMessage(
    scope: Scope,
    { to, projectId, text, attachment }: MessageInput
  ) {
    if (to && (to === scope.userId || !scope.memberIds.has(to)))
      throw new BadRequestException("Choose another member of this workspace.")
    if (projectId)
      await this.access.requireProject(scope.workspaceId, projectId)
    const data = attachment && readUpload(attachment.data)
    const message: MessageRecord = {
      id: randomUUID(),
      workspaceId: scope.workspaceId,
      senderId: scope.userId,
      recipientId: to ?? null,
      projectId: projectId ?? null,
      // A file sent on its own is listed by its name.
      text: text || attachment!.name,
      createdAt: new Date().toISOString(),
      editedAt: null,
      attachment: data
        ? { name: attachment.name, type: fileType(data), size: data.length }
        : null,
    }
    await this.repository.addMessage(message, data)
    return message
  }
  /** Someone else's message is answered like one that does not exist. */
  async editMessage(scope: Scope, id: string, { text }: MessagePatch) {
    const message = await this.repository.editMessage(
      scope.workspaceId,
      scope.userId,
      id,
      { text, editedAt: new Date().toISOString() }
    )
    if (!message) throw new NotFoundException("This message no longer exists.")
    return message
  }
  async deleteMessage({ workspaceId, userId }: Scope, id: string) {
    if (!(await this.repository.deleteMessage(workspaceId, userId, id)))
      throw new NotFoundException("This message no longer exists.")
  }
  async chatStatus(
    scope: Scope,
    { chat, typing, readAt }: ChatStatusInput
  ): Promise<ChatStatus> {
    const { workspaceId: ws, userId: me } = scope
    const now = Date.now()
    const at = new Date(now).toISOString()
    await this.repository.saveChatState(ws, me, "", { seenAt: at })
    const presence: ChatStatus["presence"] = {}
    for (const row of await this.repository.listChatStates(ws, ""))
      if (row.seenAt && scope.memberIds.has(row.userId))
        presence[row.userId] = {
          online: now - Date.parse(row.seenAt) < ONLINE_MS,
          lastActiveAt: row.seenAt,
        }
    if (!chat) return { presence, typing: [], readAt: null }

    const { to, projectId } = chat
    if (to && (to === me || !scope.memberIds.has(to)))
      throw new BadRequestException("Choose another member of this workspace.")
    if (projectId) await this.access.requireProject(ws, projectId)
    // My row is filed under the chat I see; theirs under the one they see.
    const shared = projectId ? "project:" + projectId : "team"
    await this.repository.saveChatState(ws, me, to ? "member:" + to : shared, {
      typingAt: typing ? at : null,
      // A time from the future would mark messages not yet written as read.
      ...(readAt && {
        seenAt: new Date(Math.min(Date.parse(readAt), now)).toISOString(),
      }),
    })
    const others = (
      await this.repository.listChatStates(ws, to ? "member:" + me : shared, to)
    ).filter((s) => s.userId !== me && scope.memberIds.has(s.userId))
    return {
      presence,
      typing: others
        .filter((s) => s.typingAt && now - Date.parse(s.typingAt) < TYPING_MS)
        .map((s) => s.userId),
      readAt: to ? (others[0]?.seenAt ?? null) : null,
    }
  }
}
