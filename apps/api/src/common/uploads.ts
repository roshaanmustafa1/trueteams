import { BadRequestException } from "@nestjs/common"
import { ATTACHMENT_BYTES, type FileType } from "@trueteams/api-contracts"

/** Images are recognised by their first bytes; anything else is just a file. */
export function fileType(data: Buffer): FileType {
  const head = data.subarray(0, 12).toString("latin1")
  if (head.startsWith("\x89PNG")) return "image/png"
  if (head.startsWith("\xff\xd8\xff")) return "image/jpeg"
  if (head.startsWith("GIF8")) return "image/gif"
  if (head.startsWith("RIFF") && head.endsWith("WEBP")) return "image/webp"
  return "application/octet-stream"
}

/** The bytes of a base64 upload, refused when empty or over the limit. */
export function readUpload(base64: string): Buffer {
  const data = Buffer.from(base64, "base64")
  if (!data.length || data.length > ATTACHMENT_BYTES)
    throw new BadRequestException("Attach a file of up to 2 MB.")
  return data
}
