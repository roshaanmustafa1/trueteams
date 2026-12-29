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
  UseGuards,
} from "@nestjs/common"
import {
  performanceQuerySchema,
  projectInputSchema,
  projectListRenameSchema,
  projectListSchema,
  projectPatchSchema,
  taskBulkSchema,
  taskInputSchema,
  taskMoveSchema,
  taskPatchSchema,
  taskQuerySchema,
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
import { ZodPipe } from "../common/http.js"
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
  performance(
    @WorkspaceScope() scope: Scope,
    @Param("userId") userId: string,
    @Query(new ZodPipe(performanceQuerySchema)) query: PerformanceQuery
  ) {
    return this.tasks.performance(scope, userId, query)
  }
  @Get("projects")
  @Allow("read")
  listProjects(@WorkspaceScope() scope: Scope) {
    return this.projects.listProjects(scope.workspaceId)
  }
  @Post("projects")
  @Allow("manage")
  createProject(
    @WorkspaceScope() scope: Scope,
    @Body(new ZodPipe(projectInputSchema)) input: ProjectInput
  ) {
    return this.projects.createProject(scope, input)
  }
  @Post("projects/:id/lists")
  @Allow("manage")
  addList(
    @WorkspaceScope() scope: Scope,
    @Param("id") id: string,
    @Body(new ZodPipe(projectListSchema)) input: ProjectListInput
  ) {
    return this.projects.addList(scope, id, input.name)
  }
  @Patch("projects/:id/lists")
  @Allow("manage")
  renameList(
    @WorkspaceScope() scope: Scope,
    @Param("id") id: string,
    @Body(new ZodPipe(projectListRenameSchema)) input: ProjectListRename
  ) {
    return this.projects.renameList(scope, id, input.name, input.newName)
  }
  @Post("projects/:id/lists/delete")
  @Allow("manage")
  @HttpCode(200)
  deleteList(
    @WorkspaceScope() scope: Scope,
    @Param("id") id: string,
    @Body(new ZodPipe(projectListSchema)) input: ProjectListInput
  ) {
    return this.projects.deleteList(scope, id, input.name)
  }
  @Patch("projects/:id")
  @Allow("manage")
  updateProject(
    @WorkspaceScope() scope: Scope,
    @Param("id") id: string,
    @Body(new ZodPipe(projectPatchSchema)) patch: ProjectPatch
  ) {
    return this.projects.updateProject(scope, id, patch)
  }
  @Delete("projects/:id")
  @Allow("manage")
  @HttpCode(204)
  deleteProject(@WorkspaceScope() scope: Scope, @Param("id") id: string) {
    return this.projects.deleteProject(scope.workspaceId, id)
  }

  @Get("tasks")
  @Allow("read")
  listTasks(
    @WorkspaceScope() scope: Scope,
    @Query(new ZodPipe(taskQuerySchema)) query: TaskQuery
  ) {
    return this.tasks.listTasks(scope.workspaceId, query)
  }
  @Get("tasks/:id")
  @Allow("read")
  getTask(@WorkspaceScope() scope: Scope, @Param("id") id: string) {
    return this.tasks.getTask(scope.workspaceId, id)
  }
  @Post("tasks")
  @Allow("write")
  createTask(
    @WorkspaceScope() scope: Scope,
    @Body(new ZodPipe(taskInputSchema)) input: TaskInput
  ) {
    return this.tasks.createTask(scope, input)
  }
  @Post("tasks/bulk")
  @Allow("write")
  @HttpCode(200)
  bulkUpdate(
    @WorkspaceScope() scope: Scope,
    @Body(new ZodPipe(taskBulkSchema)) input: TaskBulk
  ) {
    return this.tasks.bulkUpdate(scope, input)
  }
  @Patch("tasks/:id")
  @Allow("write")
  updateTask(
    @WorkspaceScope() scope: Scope,
    @Param("id") id: string,
    @Body(new ZodPipe(taskPatchSchema)) patch: TaskPatch
  ) {
    return this.tasks.updateTask(scope, id, patch)
  }
  @Delete("tasks/:id")
  @Allow("manage")
  @HttpCode(204)
  deleteTask(@WorkspaceScope() scope: Scope, @Param("id") id: string) {
    return this.tasks.deleteTask(scope.workspaceId, id)
  }
  @Post("tasks/:id/move")
  @Allow("write")
  @HttpCode(200)
  moveTask(
    @WorkspaceScope() scope: Scope,
    @Param("id") id: string,
    @Body(new ZodPipe(taskMoveSchema)) move: TaskMove
  ) {
    return this.tasks.moveTask(scope, id, move)
  }
}
