import { fileFits, readDataUrl } from "@/lib/files"
import { requestFile } from "../api/client"
import type { NewFile } from "../dashboard/model"

export const ACCEPTED =
  "image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip"

/** The chosen files as they are saved; throws if one is empty or too large. */
export async function readFiles(list: FileList): Promise<NewFile[]> {
  const files = [...list]
  if (!files.every(fileFits))
    throw new Error("Each file must be 2 MB or smaller.")
  return Promise.all(
    files.map(async (file) => ({
      name: file.name.slice(0, 200),
      type: file.type,
      size: file.size,
      url: await readDataUrl(file),
    }))
  )
}

/** The bytes of a file kept with a task. */
export const requestTaskFile = (workspace: string, task: string, id: string) =>
  requestFile(
    "/api/v1/workspaces/" + workspace + "/tasks/" + task + "/attachments/" + id
  )
