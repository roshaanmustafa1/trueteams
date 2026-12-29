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
  Req,
  UseGuards,
} from "@nestjs/common"
import {
  documentInputSchema,
  documentPageSchema,
  documentPatchSchema,
  documentQuerySchema,
  documentSchema,
  issueInputSchema,
  issuePageSchema,
  issuePatchSchema,
  issueQuerySchema,
  issueSchema,
  pageQuerySchema,
  reportQuerySchema,
  reportSchema,
  testCaseSchema,
  testInputSchema,
  testPageSchema,
  testPatchSchema,
  timeEntrySchema,
  timeInputSchema,
  timePageSchema,
  timePatchSchema,
  timeQuerySchema,
  timerResponseSchema,
  timerSchema,
  timerStartSchema,
  timerStopSchema,
  type DocumentInput,
  type DocumentPatch,
  type DocumentQuery,
  type IssueInput,
  type IssuePatch,
  type IssueQuery,
  type ReportQuery,
  type TestInput,
  type TestPatch,
  type TimeInput,
  type TimePatch,
  type TimeQuery,
  type TimerStart,
  type TimerStop,
} from "@trueteams/api-contracts"
import { fromNodeHeaders } from "better-auth/node"
import type { Auth } from "../auth/auth.js"
import {
  Allow,
  AUTH,
  WorkspaceGuard,
  WorkspaceScope,
} from "../common/guards.js"
import { validId, ZodPipe, type ApiRequest } from "../common/http.js"
import type { Scope } from "../work/scope.js"
import { RecordsService } from "./records.service.js"

@Controller("api/v1/workspaces/:workspaceId")
@UseGuards(WorkspaceGuard)
export class RecordsController {
  constructor(
    @Inject(RecordsService) private readonly records: RecordsService,
    @Inject(AUTH) private readonly auth: Auth
  ) {}

  @Get("documents")
  @Allow("read")
  @SerializeOptions({ schema: documentPageSchema })
  listDocuments(
    @WorkspaceScope() scope: Scope,
    @Query(new ZodPipe(documentQuerySchema)) query: DocumentQuery
  ) {
    return this.records.listDocuments(scope.workspaceId, query)
  }
  @Post("documents")
  @Allow("write")
  @SerializeOptions({ schema: documentSchema })
  createDocument(
    @WorkspaceScope() scope: Scope,
    @Body(new ZodPipe(documentInputSchema)) input: DocumentInput
  ) {
    return this.records.createDocument(scope.workspaceId, input)
  }
  @Patch("documents/:id")
  @Allow("write")
  @SerializeOptions({ schema: documentSchema })
  updateDocument(
    @WorkspaceScope() scope: Scope,
    @Param("id", validId) id: string,
    @Body(new ZodPipe(documentPatchSchema)) patch: DocumentPatch
  ) {
    return this.records.updateDocument(scope.workspaceId, id, patch)
  }
  @Delete("documents/:id")
  @Allow("write")
  @HttpCode(204)
  deleteDocument(
    @WorkspaceScope() scope: Scope,
    @Param("id", validId) id: string
  ) {
    return this.records.remove("documents", scope.workspaceId, id)
  }

  @Get("time-entries")
  @Allow("read")
  @SerializeOptions({ schema: timePageSchema })
  listTime(
    @WorkspaceScope() scope: Scope,
    @Query(new ZodPipe(timeQuerySchema)) query: TimeQuery
  ) {
    return this.records.listTime(scope.workspaceId, query)
  }
  @Post("time-entries")
  @Allow("write")
  @SerializeOptions({ schema: timeEntrySchema })
  createTime(
    @WorkspaceScope() scope: Scope,
    @Body(new ZodPipe(timeInputSchema)) input: TimeInput
  ) {
    return this.records.createTime(scope, input)
  }
  @Patch("time-entries/:id")
  @Allow("write")
  @SerializeOptions({ schema: timeEntrySchema })
  updateTime(
    @WorkspaceScope() scope: Scope,
    @Param("id", validId) id: string,
    @Body(new ZodPipe(timePatchSchema)) patch: TimePatch
  ) {
    return this.records.updateTime(scope, id, patch)
  }
  @Delete("time-entries/:id")
  @Allow("write")
  @HttpCode(204)
  deleteTime(@WorkspaceScope() scope: Scope, @Param("id", validId) id: string) {
    return this.records.deleteTime(scope, id)
  }

  @Get("timer")
  @Allow("read")
  @SerializeOptions({ schema: timerResponseSchema })
  getTimer(@WorkspaceScope() scope: Scope) {
    return this.records.getTimer(scope)
  }
  @Post("timer")
  @Allow("write")
  @SerializeOptions({ schema: timerSchema })
  startTimer(
    @WorkspaceScope() scope: Scope,
    @Body(new ZodPipe(timerStartSchema)) input: TimerStart,
    @Req() request: ApiRequest
  ) {
    return this.records.startTimer(scope, input, async (id) => {
      const mine = await this.auth.api.listOrganizations({
        headers: fromNodeHeaders(request.headers),
      })
      return mine.find((workspace) => workspace.id === id)?.name
    })
  }
  @Post("timer/stop")
  @Allow("write")
  @SerializeOptions({ schema: timeEntrySchema })
  stopTimer(
    @WorkspaceScope() scope: Scope,
    @Body(new ZodPipe(timerStopSchema)) input: TimerStop
  ) {
    return this.records.stopTimer(scope, input)
  }
  @Delete("timer")
  @Allow("write")
  @HttpCode(204)
  discardTimer(@WorkspaceScope() scope: Scope) {
    return this.records.discardTimer(scope)
  }

  @Get("issues")
  @Allow("read")
  @SerializeOptions({ schema: issuePageSchema })
  listIssues(
    @WorkspaceScope() scope: Scope,
    @Query(new ZodPipe(issueQuerySchema)) query: IssueQuery
  ) {
    return this.records.listIssues(scope.workspaceId, query)
  }
  @Post("issues")
  @Allow("write")
  @SerializeOptions({ schema: issueSchema })
  createIssue(
    @WorkspaceScope() scope: Scope,
    @Body(new ZodPipe(issueInputSchema)) input: IssueInput
  ) {
    return this.records.createIssue(scope, input)
  }
  @Patch("issues/:id")
  @Allow("write")
  @SerializeOptions({ schema: issueSchema })
  updateIssue(
    @WorkspaceScope() scope: Scope,
    @Param("id", validId) id: string,
    @Body(new ZodPipe(issuePatchSchema)) patch: IssuePatch
  ) {
    return this.records.updateIssue(scope, id, patch)
  }
  @Delete("issues/:id")
  @Allow("write")
  @HttpCode(204)
  deleteIssue(
    @WorkspaceScope() scope: Scope,
    @Param("id", validId) id: string
  ) {
    return this.records.remove("issues", scope.workspaceId, id)
  }

  @Get("test-cases")
  @Allow("read")
  @SerializeOptions({ schema: testPageSchema })
  listTests(
    @WorkspaceScope() scope: Scope,
    @Query(new ZodPipe(pageQuerySchema))
    query: { page: number; pageSize: number }
  ) {
    return this.records.listTests(scope.workspaceId, query)
  }
  @Post("test-cases")
  @Allow("write")
  @SerializeOptions({ schema: testCaseSchema })
  createTest(
    @WorkspaceScope() scope: Scope,
    @Body(new ZodPipe(testInputSchema)) input: TestInput
  ) {
    return this.records.createTest(scope.workspaceId, input)
  }
  @Patch("test-cases/:id")
  @Allow("write")
  @SerializeOptions({ schema: testCaseSchema })
  updateTest(
    @WorkspaceScope() scope: Scope,
    @Param("id", validId) id: string,
    @Body(new ZodPipe(testPatchSchema)) patch: TestPatch
  ) {
    return this.records.updateTest(scope.workspaceId, id, patch)
  }
  @Delete("test-cases/:id")
  @Allow("write")
  @HttpCode(204)
  deleteTest(@WorkspaceScope() scope: Scope, @Param("id", validId) id: string) {
    return this.records.remove("tests", scope.workspaceId, id)
  }

  @Get("reports/summary")
  @Allow("read")
  @SerializeOptions({ schema: reportSchema })
  report(
    @WorkspaceScope() scope: Scope,
    @Query(new ZodPipe(reportQuerySchema)) query: ReportQuery
  ) {
    return this.records.report(scope, query)
  }
}
