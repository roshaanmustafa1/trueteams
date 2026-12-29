import { randomUUID } from "node:crypto"
import { Inject, Injectable, NotFoundException } from "@nestjs/common"
import type {
  ActivityRecord,
  ProjectRecord,
  TaskRecord,
} from "@trueteams/api-contracts"
import { WORK_REPOSITORY, type WorkRepository } from "./repository.js"
import type { Scope } from "./scope.js"

/** Lookups and the activity log, shared by the services in this folder. */
@Injectable()
export class WorkAccess {
  constructor(
    @Inject(WORK_REPOSITORY) private readonly repository: WorkRepository
  ) {}

  async requireProject(
    workspaceId: string,
    id: string
  ): Promise<ProjectRecord> {
    const project = (await this.repository.listProjects(workspaceId)).find(
      (p) => p.id === id
    )
    if (!project) throw new NotFoundException("This project no longer exists.")
    return project
  }
  async getTask(workspaceId: string, id: string): Promise<TaskRecord> {
    const task = (await this.repository.listTasks(workspaceId)).find(
      (t) => t.id === id
    )
    if (!task) throw new NotFoundException("This task no longer exists.")
    return task
  }
  record(
    scope: Scope,
    taskIds: string[],
    action: ActivityRecord["action"],
    moved: Pick<
      ActivityRecord,
      "fromStage" | "toStage" | "fromDue" | "toDue"
    > = {}
  ) {
    const createdAt = new Date().toISOString()
    return this.repository.addActivity(
      taskIds.map((taskId) => ({
        id: randomUUID(),
        workspaceId: scope.workspaceId,
        taskId,
        actorId: scope.userId,
        action,
        createdAt,
        ...moved,
      }))
    )
  }
}
