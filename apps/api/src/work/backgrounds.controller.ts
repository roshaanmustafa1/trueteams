import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Inject,
  Param,
  Post,
  SerializeOptions,
  StreamableFile,
  UseGuards,
} from "@nestjs/common"
import {
  backgroundInputSchema,
  backgroundSchema,
  type BackgroundInput,
} from "@trueteams/api-contracts"
import { Allow, WorkspaceGuard, WorkspaceScope } from "../common/guards.js"
import { validId, ZodPipe } from "../common/http.js"
import { BackgroundsService } from "./backgrounds.service.js"
import type { Scope } from "./scope.js"

/** Always the caller's own pictures, the same ones in every workspace. */
@Controller("api/v1/workspaces/:workspaceId/backgrounds")
@UseGuards(WorkspaceGuard)
export class BackgroundsController {
  constructor(
    @Inject(BackgroundsService) private readonly backgrounds: BackgroundsService
  ) {}

  @Get()
  @Allow("read")
  @SerializeOptions({ schema: backgroundSchema })
  list(@WorkspaceScope() scope: Scope) {
    return this.backgrounds.list(scope.userId)
  }
  @Post()
  @Allow("read")
  @SerializeOptions({ schema: backgroundSchema })
  add(
    @WorkspaceScope() scope: Scope,
    @Body(new ZodPipe(backgroundInputSchema)) input: BackgroundInput
  ) {
    return this.backgrounds.add(scope.userId, input)
  }
  // A picture never changes, so the browser need not ask for it on every visit.
  @Get(":id")
  @Allow("read")
  @Header("cache-control", "private, max-age=2592000, immutable")
  async read(@WorkspaceScope() scope: Scope, @Param("id", validId) id: string) {
    const file = await this.backgrounds.read(scope.userId, id)
    return new StreamableFile(file.data, {
      type: file.type,
      disposition: "attachment; filename*=UTF-8''background",
    })
  }
  @Delete(":id")
  @Allow("read")
  @HttpCode(204)
  remove(@WorkspaceScope() scope: Scope, @Param("id", validId) id: string) {
    return this.backgrounds.remove(scope.userId, id)
  }
}
