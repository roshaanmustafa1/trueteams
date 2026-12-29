import { randomUUID } from "node:crypto"
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common"
import {
  measurePerformance,
  taskStages,
  type Page,
  type PerformanceQuery,
  type ProjectRecord,
  type TaskBulk,
  type TaskInput,
  type TaskMove,
  type TaskPatch,
  type TaskQuery,
  type TaskRecord,
} from "@trueteams/api-contracts"
import { pageOf } from "../common/paging.js"
import { defined } from "../common/patch.js"
import {
  RECORDS_REPOSITORY,
  type RecordsRepository,
} from "../records/repository.js"
import { WORK_REPOSITORY, type WorkRepository } from "./repository.js"
import type { Scope } from "./scope.js"
import { WorkAccess } from "./work-access.js"

/** A card can only sit in a column its project has. */
function requireStage(project: ProjectRecord, stage: string) {
  if (![...taskStages, ...project.lists].includes(stage))
    throw new BadRequestException(
      "This project has no list named " + stage + "."
    )
}

function change(previous: TaskRecord, next: TaskRecord) {
  if (previous.stage === next.stage) return "updated"
  if (next.stage === "Done") return "completed"
  return previous.stage === "Done" ? "reopened" : "updated"
}

function history(previous: TaskRecord, next: TaskRecord) {
  return {
    ...(previous.stage !== next.stage && {
      fromStage: previous.stage,
      toStage: next.stage,
    }),
    ...(previous.due !== next.due && {
      fromDue: previous.due,
      toDue: next.due,
    }),
  }
}

/** Tasks: finding, changing and moving them, and how they went. */
@Injectable()
export class TasksService {
  constructor(
    @Inject(WORK_REPOSITORY) private readonly repository: WorkRepository,
    @Inject(RECORDS_REPOSITORY) private readonly records: RecordsRepository,
    @Inject(WorkAccess) private readonly access: WorkAccess
  ) {}

  async listTasks(
    workspaceId: string,
    query: TaskQuery
  ): Promise<Page<TaskRecord>> {
    const needle = query.query?.toLowerCase()
    const all = (await this.repository.listTasks(workspaceId)).filter(
      (t) =>
        (!query.projectId || t.projectId === query.projectId) &&
        (!query.assigneeId ||
          t.assigneeId === query.assigneeId ||
          t.coAssigneeIds.includes(query.assigneeId)) &&
        (!query.stage || t.stage === query.stage) &&
        (!query.priority || t.priority === query.priority) &&
        (!needle || t.title.toLowerCase().includes(needle))
    )
    return pageOf(all, query)
  }
  getTask(workspaceId: string, id: string): Promise<TaskRecord> {
    return this.access.getTask(workspaceId, id)
  }
  async deleteTask(workspaceId: string, id: string) {
    await this.access.getTask(workspaceId, id)
    await this.repository.deleteTask(workspaceId, id)
  }
  /** Owners and admins see anyone; everyone else sees only themselves. */
  async performance(scope: Scope, userId: string, query: PerformanceQuery) {
    if (!scope.manager && userId !== scope.userId)
      throw new ForbiddenException("You can see only your own performance.")
    if (!scope.memberIds.has(userId))
      throw new NotFoundException("This member is not in the workspace.")
    const [tasks, activity, time] = await Promise.all([
      this.repository.listTasks(scope.workspaceId),
      this.repository.listActivity(scope.workspaceId),
      this.records.list("time", scope.workspaceId),
    ])
    return measurePerformance({
      ...query,
      userId,
      tasks: tasks.map((t) => ({
        id: t.id,
        assignees: [t.assigneeId, ...t.coAssigneeIds],
        due: t.due,
        done: t.stage === "Done",
      })),
      activity: activity.map((a) => ({
        taskId: a.taskId,
        action: a.action,
        at: a.createdAt,
        toStage: a.toStage,
        toDue: a.toDue,
      })),
      time,
    })
  }
  async createTask(
    scope: Scope,
    { dueDefaulted, ...input }: TaskInput
  ): Promise<TaskRecord> {
    const task: TaskRecord = {
      ...input,
      start: input.start ?? input.due,
      labels: [...new Set(input.labels)],
      id: randomUUID(),
      workspaceId: scope.workspaceId,
      version: 1,
    }
    await this.validate(scope, task)
    await this.repository.saveTasks([task])
    await this.access.record(scope, [task.id], "created", {
      toStage: task.stage,
      ...(!dueDefaulted && { toDue: task.due }),
    })
    return task
  }
  async updateTask(
    scope: Scope,
    id: string,
    { version, ...patch }: TaskPatch
  ): Promise<TaskRecord> {
    const previous = await this.access.getTask(scope.workspaceId, id)
    if (previous.version !== version)
      throw new ConflictException(
        "This task changed since you opened it. Reload and try again."
      )
    const next: TaskRecord = {
      ...previous,
      ...defined(patch),
      version: version + 1,
    }
    next.labels = [...new Set(next.labels)]
    // Moving the due date earlier carries an untouched start date with it.
    if (patch.start === undefined && next.start > next.due)
      next.start = next.due
    await this.validate(scope, next, previous)
    if (next.stage === previous.stage) await this.repository.saveTasks([next])
    else await this.repository.placeTask(next)
    await this.access.record(
      scope,
      [id],
      change(previous, next),
      history(previous, next)
    )
    return next
  }
  async moveTask(scope: Scope, id: string, move: TaskMove) {
    const previous = await this.access.getTask(scope.workspaceId, id)
    if (move.beforeId) {
      const anchor = await this.access.getTask(scope.workspaceId, move.beforeId)
      if (anchor.id === id || anchor.stage !== move.stage)
        throw new BadRequestException("Choose a task in the target column.")
    }
    requireStage(
      await this.access.requireProject(scope.workspaceId, previous.projectId),
      move.stage
    )
    const next = {
      ...previous,
      stage: move.stage,
      version: previous.version + 1,
    }
    await this.repository.placeTask(next, move.beforeId)
    // Reordering within a column is not news.
    if (next.stage !== previous.stage)
      await this.access.record(
        scope,
        [id],
        change(previous, next),
        history(previous, next)
      )
    return next
  }
  /** Every task is checked before any is written. */
  async bulkUpdate(scope: Scope, { ids, ...fields }: TaskBulk) {
    const tasks = await this.repository.listTasks(scope.workspaceId)
    const next: TaskRecord[] = []
    for (const id of new Set(ids)) {
      const previous = tasks.find((t) => t.id === id)
      if (!previous) throw new NotFoundException("A selected task is missing.")
      const task = {
        ...previous,
        ...defined(fields),
        version: previous.version + 1,
      }
      await this.validate(scope, task, previous)
      next.push(task)
    }
    await this.repository.saveTasks(next)
    for (const task of next) {
      const previous = tasks.find((t) => t.id === task.id)!
      await this.access.record(
        scope,
        [task.id],
        change(previous, task),
        history(previous, task)
      )
    }
    return next
  }

  private async validate(
    scope: Scope,
    task: TaskRecord,
    previous?: TaskRecord
  ) {
    const project = await this.access.requireProject(
      scope.workspaceId,
      task.projectId
    )
    if (project.archived && project.id !== previous?.projectId)
      throw new BadRequestException("This project is archived.")
    requireStage(project, task.stage)
    // A former member may stay on a task, but cannot be newly assigned.
    if (
      task.assigneeId !== previous?.assigneeId &&
      !scope.memberIds.has(task.assigneeId)
    )
      throw new BadRequestException("Choose a member of this workspace.")
    task.coAssigneeIds = [...new Set(task.coAssigneeIds)].filter(
      (id) => id !== task.assigneeId
    )
    const kept = new Set(previous?.coAssigneeIds)
    if (
      task.coAssigneeIds.some((id) => !kept.has(id) && !scope.memberIds.has(id))
    )
      throw new BadRequestException("Choose a member of this workspace.")
    if (task.start > task.due)
      throw new BadRequestException(
        "The start date must be on or before the due date."
      )
  }
}
