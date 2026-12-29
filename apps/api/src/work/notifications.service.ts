import { Inject, Injectable, NotFoundException } from "@nestjs/common"
import type { NotificationRecord, Page } from "@trueteams/api-contracts"
import { pageOf, type PageQuery } from "../common/paging.js"
import { WORK_REPOSITORY, type WorkRepository } from "./repository.js"
import type { Scope } from "./scope.js"

/** What others did, and whether the caller has read it. */
@Injectable()
export class NotificationsService {
  constructor(
    @Inject(WORK_REPOSITORY) private readonly repository: WorkRepository
  ) {}

  async listNotifications(
    scope: Scope,
    query: PageQuery
  ): Promise<Page<NotificationRecord>> {
    return pageOf(await this.notifications(scope), query)
  }
  async setRead(scope: Scope, id: string, read: boolean) {
    const found = (await this.notifications(scope)).find((n) => n.id === id)
    if (!found) throw new NotFoundException("Notification not found.")
    await this.repository.setActivityRead(
      scope.workspaceId,
      scope.userId,
      [id],
      read
    )
    return { ...found, read }
  }
  async readAll(scope: Scope) {
    const ids = (await this.notifications(scope)).map((n) => n.id)
    await this.repository.setActivityRead(
      scope.workspaceId,
      scope.userId,
      ids,
      true
    )
  }

  private async notifications(scope: Scope): Promise<NotificationRecord[]> {
    const [activity, read] = await Promise.all([
      this.repository.listActivity(scope.workspaceId),
      this.repository.readActivityIds(scope.workspaceId, scope.userId),
    ])
    return activity
      .filter((a) => a.actorId !== scope.userId)
      .map((a) => ({ ...a, read: read.has(a.id) }))
  }
}
