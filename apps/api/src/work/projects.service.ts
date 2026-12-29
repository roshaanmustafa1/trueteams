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
  taskStages,
  type ProjectInput,
  type ProjectPatch,
  type ProjectRecord,
} from "@trueteams/api-contracts"
import { defined } from "../common/patch.js"
import {
  RECORDS_REPOSITORY,
  type RecordsRepository,
} from "../records/repository.js"
import { WORK_REPOSITORY, type WorkRepository } from "./repository.js"
import type { Scope } from "./scope.js"
import { WorkAccess } from "./work-access.js"

const MAX_LISTS = 12

/** Projects and the board lists that belong to them. */
@Injectable()
export class ProjectsService {
  constructor(
    @Inject(WORK_REPOSITORY) private readonly repository: WorkRepository,
    @Inject(RECORDS_REPOSITORY) private readonly records: RecordsRepository,
    @Inject(WorkAccess) private readonly access: WorkAccess
  ) {}

  listProjects(workspaceId: string) {
    return this.repository.listProjects(workspaceId)
  }
  async createProject(
    { workspaceId, memberIds }: Scope,
    input: ProjectInput
  ): Promise<ProjectRecord> {
    await this.requireFreeName(workspaceId, input.name)
    const project = {
      ...input,
      memberIds: this.requireMembers(memberIds, input.memberIds),
      id: randomUUID(),
      workspaceId,
      archived: false,
      lists: [],
      listOwners: {},
    }
    await this.repository.saveProject(project)
    return project
  }
  async updateProject(
    { workspaceId, memberIds }: Scope,
    id: string,
    patch: ProjectPatch
  ) {
    const project = await this.access.requireProject(workspaceId, id)
    if (patch.name !== undefined)
      await this.requireFreeName(workspaceId, patch.name, id)
    const next: ProjectRecord = { ...project, ...defined(patch) }
    if (patch.memberIds)
      next.memberIds = this.requireMembers(memberIds, patch.memberIds)
    await this.repository.saveProject(next)
    return next
  }
  async addList({ workspaceId, userId }: Scope, id: string, name: string) {
    const project = await this.access.requireProject(workspaceId, id)
    const taken = [...taskStages, ...project.lists]
    if (taken.some((list) => list.toLowerCase() === name.toLowerCase()))
      throw new ConflictException("This board already has that list.")
    if (project.lists.length >= MAX_LISTS)
      throw new BadRequestException(
        "A project can have up to " + MAX_LISTS + " lists of its own."
      )
    const next = {
      ...project,
      lists: [...project.lists, name],
      listOwners: { ...project.listOwners, [name]: userId },
    }
    await this.repository.saveProject(next)
    return next
  }
  async renameList(scope: Scope, id: string, name: string, newName: string) {
    const project = await this.requireList(scope, id, name)
    const taken = [...taskStages, ...project.lists.filter((l) => l !== name)]
    if (taken.some((list) => list.toLowerCase() === newName.toLowerCase()))
      throw new ConflictException("This board already has that list.")
    const { [name]: creator, ...others } = project.listOwners
    const next = {
      ...project,
      lists: project.lists.map((list) => (list === name ? newName : list)),
      listOwners: { ...others, ...(creator && { [newName]: creator }) },
    }
    await this.repository.changeList(next, name, newName)
    return next
  }
  /** Its cards are kept: they go back to the first column. */
  async deleteList(scope: Scope, id: string, name: string) {
    const project = await this.requireList(scope, id, name)
    const listOwners = { ...project.listOwners }
    delete listOwners[name]
    const next = {
      ...project,
      lists: project.lists.filter((list) => list !== name),
      listOwners,
    }
    await this.repository.changeList(next, name, taskStages[0])
    return next
  }
  /** Only whoever made a list, or the workspace owner, may change it. */
  private async requireList(scope: Scope, id: string, name: string) {
    const project = await this.access.requireProject(scope.workspaceId, id)
    if (!project.lists.includes(name))
      throw new NotFoundException("This list no longer exists.")
    if (!scope.owner && project.listOwners[name] !== scope.userId)
      throw new ForbiddenException(
        "Only the person who made this list, or the owner, can change it."
      )
    return project
  }
  /** Without repeats; everyone listed must belong to the workspace. */
  private requireMembers(allowed: ReadonlySet<string>, ids: string[]) {
    if (ids.some((id) => !allowed.has(id)))
      throw new BadRequestException("Choose members of this workspace.")
    return [...new Set(ids)]
  }
  async deleteProject(workspaceId: string, id: string) {
    await this.access.requireProject(workspaceId, id)
    const tasks = await this.repository.listTasks(workspaceId)
    if (tasks.some((t) => t.projectId === id))
      throw new ConflictException(
        "Only a project without tasks can be deleted. Archive it instead."
      )
    const linked = await Promise.all([
      this.records.list("documents", workspaceId),
      this.records.list("issues", workspaceId),
      this.records.list("tests", workspaceId),
    ])
    if (linked.flat().some((item) => item.projectId === id))
      throw new ConflictException(
        "Documents, issues or test cases still use this project. Move or delete them, or archive the project."
      )
    await this.repository.deleteProject(workspaceId, id)
  }

  private async requireFreeName(
    workspaceId: string,
    name: string,
    except?: string
  ) {
    const projects = await this.repository.listProjects(workspaceId)
    if (
      projects.some(
        (p) => p.id !== except && p.name.toLowerCase() === name.toLowerCase()
      )
    )
      throw new ConflictException("A project with this name already exists.")
  }
}
