import { randomUUID } from "node:crypto"
import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common"
import {
  BACKGROUND_BYTES,
  BACKGROUND_LIMIT,
  type BackgroundInput,
  type BackgroundRecord,
} from "@trueteams/api-contracts"
import { fileType } from "../common/uploads.js"
import { WORK_REPOSITORY, type WorkRepository } from "./repository.js"

/** The pictures one person keeps for the background of the app. */
@Injectable()
export class BackgroundsService {
  constructor(
    @Inject(WORK_REPOSITORY) private readonly repository: WorkRepository
  ) {}

  list(userId: string) {
    return this.repository.listBackgrounds(userId)
  }
  async add(userId: string, input: BackgroundInput) {
    const data = Buffer.from(input.data, "base64")
    const type = fileType(data)
    // The app converts pictures before it sends them. Browsers that cannot
    // write WebP send JPEG.
    if (type !== "image/webp" && type !== "image/jpeg")
      throw new BadRequestException("Choose a WebP or JPEG picture.")
    if (data.length > BACKGROUND_BYTES)
      throw new BadRequestException("This picture is too large.")
    const record: BackgroundRecord = {
      id: randomUUID(),
      type,
      size: data.length,
      createdAt: new Date().toISOString(),
    }
    if (!(await this.repository.addBackground(userId, record, data)))
      throw new BadRequestException(
        `You can keep up to ${BACKGROUND_LIMIT} pictures.`
      )
    return record
  }
  async read(userId: string, id: string) {
    const file = await this.repository.readBackground(userId, id)
    if (!file) throw new NotFoundException("This picture no longer exists.")
    return file
  }
  async remove(userId: string, id: string) {
    if (!(await this.repository.deleteBackground(userId, id)))
      throw new NotFoundException("This picture no longer exists.")
  }
}
