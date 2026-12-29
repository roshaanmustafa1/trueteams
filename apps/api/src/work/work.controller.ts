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
  UseGuards,
} from "@nestjs/common"
import {
  performanceQuerySchema,
  performanceSchema,
  projectInputSchema,
  projectListRenameSchema,
  projectListSchema,
  projectPatchSchema,
  projectSchema,
  taskBulkSchema,
  taskInputSchema,
  taskMoveSchema,
  taskPageSchema,
  taskPatchSchema,
  taskQuerySchema,
  taskSchema,
  type PerformanceQuery,
  type ProjectInput,
  type ProjectListInput,
  type ProjectListRename,
  type ProjectPatch,
  type TaskBulk,
  type TaskInput,
  type TaskMove,
  type TaskPatch,
  type TaskQuery,
} from "@trueteams/api-contracts"
import { Allow, WorkspaceGuard, WorkspaceScope } from "../common/guards.js"
import { validId, ZodPipe } from "../common/http.js"
import { ProjectsService } from "./projects.service.js"
import type { Scope } from "./scope.js"
import { TasksService } from "./tasks.service.js"

@Controller("api/v1/workspaces/:workspaceId")
@UseGuards(WorkspaceGuard)
export class WorkController {
  constructor(
    @Inject(ProjectsService) private readonly projects: ProjectsService,
    @Inject(TasksService) private readonly tasks: TasksService
  ) {}

  @Get("performance/:userId")
  @Allow("read")
  @SerializeOptions({ schema: performanceSchema })
  performance(
    @WorkspaceScope() scope: Scope,
    @Param("userId", validId) userId: string,
    @Query(new ZodPipe(performanceQuerySchema)) query: PerformanceQuery
  ) {
    return this.tasks.performance(scope, userId, query)
  }
  @Get("projects")
  @Allow("read")
  @SerializeOptions({ schema: projectSchema })
  listProjects(@WorkspaceScope() scope: Scope) {
    return this.projects.listProjects(scope.workspaceId)
  }
  @Post("projects")
  @Allow("manage")
  @SerializeOptions({ schema: projectSchema })
  createProject(
    @WorkspaceScope() scope: Scope,
    @Body(new ZodPipe(projectInputSchema)) input: ProjectInput
  ) {
    return this.projects.createProject(scope, input)
  }
  @Post("projects/:id/lists")
  @Allow("manage")
  @SerializeOptions({ schema: projectSchema })
  addList(
    @WorkspaceScope() scope: Scope,
    @Param("id", validId) id: string,
    @Body(new ZodPipe(projectListSchema)) input: ProjectListInput
  ) {
    return this.projects.addList(scope, id, input.name)
  }
  @Patch("projects/:id/lists")
  @Allow("manage")
  @SerializeOptions({ schema: projectSchema })
  renameList(
    @WorkspaceScope() scope: Scope,
    @Param("id", validId) id: string,
    @Body(new ZodPipe(projectListRenameSchema)) input: ProjectListRename
  ) {
    return this.projects.renameList(scope, id, input.name, input.newName)
  }
  @Post("projects/:id/lists/delete")
  @Allow("manage")
  @HttpCode(200)
  @SerializeOptions({ schema: projectSchema })
  deleteList(
    @WorkspaceScope() scope: Scope,
    @Param("id", validId) id: string,
    @Body(new ZodPipe(projectListSchema)) input: ProjectListInput
  ) {
    return this.projects.deleteList(scope, id, input.name)
  }
  @Patch("projects/:id")
  @Allow("manage")
  @SerializeOptions({ schema: projectSchema })
  updateProject(
    @WorkspaceScope() scope: Scope,
    @Param("id", validId) id: string,
    @Body(new ZodPipe(projectPatchSchema)) patch: ProjectPatch
  ) {
    return this.projects.updateProject(scope, id, patch)
  }
  @Delete("projects/:id")
  @Allow("manage")
  @HttpCode(204)
  deleteProject(
    @WorkspaceScope() scope: Scope,
    @Param("id", validId) id: string
  ) {
    return this.projects.deleteProject(scope.workspaceId, id)
  }

  @Get("tasks")
  @Allow("read")
  @SerializeOptions({ schema: taskPageSchema })
  listTasks(
    @WorkspaceScope() scope: Scope,
    @Query(new ZodPipe(taskQuerySchema)) query: TaskQuery
  ) {
    return this.tasks.listTasks(scope.workspaceId, query)
  }
  @Get("tasks/:id")
  @Allow("read")
  @SerializeOptions({ schema: taskSchema })
  getTask(@WorkspaceScope() scope: Scope, @Param("id", validId) id: string) {
    return this.tasks.getTask(scope.workspaceId, id)
  }
  @Post("tasks")
  @Allow("write")
  @SerializeOptions({ schema: taskSchema })
  createTask(
    @WorkspaceScope() scope: Scope,
    @Body(new ZodPipe(taskInputSchema)) input: TaskInput
  ) {
    return this.tasks.createTask(scope, input)
  }
  @Post("tasks/bulk")
  @Allow("write")
  @HttpCode(200)
  @SerializeOptions({ schema: taskSchema })
  bulkUpdate(
    @WorkspaceScope() scope: Scope,
    @Body(new ZodPipe(taskBulkSchema)) input: TaskBulk
  ) {
    return this.tasks.bulkUpdate(scope, input)
  }
  @Patch("tasks/:id")
  @Allow("write")
  @SerializeOptions({ schema: taskSchema })
  updateTask(
    @WorkspaceScope() scope: Scope,
    @Param("id", validId) id: string,
    @Body(new ZodPipe(taskPatchSchema)) patch: TaskPatch
  ) {
    return this.tasks.updateTask(scope, id, patch)
  }
  @Delete("tasks/:id")
  @Allow("manage")
  @HttpCode(204)
  deleteTask(@WorkspaceScope() scope: Scope, @Param("id", validId) id: string) {
    return this.tasks.deleteTask(scope.workspaceId, id)
  }
  @Post("tasks/:id/move")
  @Allow("write")
  @HttpCode(200)
  @SerializeOptions({ schema: taskSchema })
  moveTask(
    @WorkspaceScope() scope: Scope,
    @Param("id", validId) id: string,
    @Body(new ZodPipe(taskMoveSchema)) move: TaskMove
  ) {
    return this.tasks.moveTask(scope, id, move)
  }
}
