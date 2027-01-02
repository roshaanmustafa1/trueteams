import {
  Controller,
  Get,
  Inject,
  Req,
  SerializeOptions,
  UseGuards,
} from "@nestjs/common"
import {
  snapshotSchema,
  workspaceRoles,
  type WorkspaceSnapshot,
} from "@trueteams/api-contracts"
import { fromNodeHeaders } from "better-auth/node"
import type { Auth } from "./auth/auth.js"
import { Allow, AUTH, WorkspaceGuard, WorkspaceScope } from "./common/guards.js"
import type { ApiRequest } from "./common/http.js"
import {
  RECORDS_REPOSITORY,
  type RecordsRepository,
} from "./records/repository.js"
import { WORK_REPOSITORY, type WorkRepository } from "./work/repository.js"
import type { Scope } from "./work/scope.js"

const ACTIVITY_LIMIT = 500

/** Better Auth may store several, as "admin,member"; the strongest counts. */
const highestRole = (stored: string) =>
  workspaceRoles.find((role) => stored.split(",").includes(role)) ?? "member"

@Controller("api/v1/workspaces/:workspaceId")
@UseGuards(WorkspaceGuard)
export class SnapshotController {
  constructor(
    @Inject(AUTH) private readonly auth: Auth,
    @Inject(WORK_REPOSITORY) private readonly work: WorkRepository,
    @Inject(RECORDS_REPOSITORY) private readonly records: RecordsRepository
  ) {}

  @Get("snapshot")
  @Allow("read")
  @SerializeOptions({ schema: snapshotSchema })
  async snapshot(
    @WorkspaceScope() scope: Scope,
    @Req() request: ApiRequest
  ): Promise<WorkspaceSnapshot> {
    const { workspaceId: id, userId } = scope
    // Keep each wave within the shared hosting pool.
    const [{ members }, projects, tasks, activity] = await Promise.all([
      this.auth.api.listMembers({
        headers: fromNodeHeaders(request.headers),
        query: { organizationId: id },
      }),
      this.work.listProjects(id),
      this.work.listTasks(id),
      this.work.listActivity(id, ACTIVITY_LIMIT),
    ])
    const [subtasks, comments, attachments, finished, read] = await Promise.all(
      [
        this.work.listSubtasks(id),
        this.work.listComments(id),
        this.work.listAttachments(id),
        this.work.listFinished(id),
        this.work.readActivityIds(
          id,
          userId,
          activity.map((a) => a.id)
        ),
      ]
    )
    const [documents, time, issues, tests] = await Promise.all([
      this.records.list("documents", id),
      this.records.list("time", id),
      this.records.list("issues", id),
      this.records.list("tests", id),
    ])
    const timer = await this.records.getTimer(userId)
    return {
      viewerId: userId,
      members: members.map((m) => ({
        userId: m.userId,
        name: m.user.name,
        image: m.user.image ?? null,
        role: highestRole(m.role),
      })),
      projects,
      tasks,
      finished,
      subtasks,
      comments,
      attachments,
      activity: activity.map((a) => ({
        ...a,
        // What you did yourself is never unread.
        read: a.actorId === userId || read.has(a.id),
      })),
      documents,
      time,
      issues,
      tests,
      timer: timer?.workspaceId === id ? timer : null,
    }
  }
}
