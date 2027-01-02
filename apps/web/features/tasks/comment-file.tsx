import { DownloadIcon, FileTextIcon } from "@/components/icons/hover-icons"
import { useCallback } from "react"
import { useTranslation } from "react-i18next"
import { useObjectUrl } from "@/hooks/use-object-url"
import { fileSize } from "@/lib/files"
import { useWorkspace } from "../dashboard/context"
import type { Task, TaskFile } from "../dashboard/model"
import { requestTaskFile } from "./files"

/** A file sent with a comment: a picture is shown, anything downloads. */
export function CommentFile({ task, file }: { task: Task; file: TaskFile }) {
  const { t } = useTranslation()
  const { data } = useWorkspace()
  const workspace = data.workspace.id
  // The demo keeps the file's address with it; a saved file is fetched.
  const load = useCallback(
    () => requestTaskFile(workspace, task.id, file.id),
    [workspace, task.id, file.id]
  )
  const { url: fetched } = useObjectUrl(file.url ? null : load)
  const url = file.url ?? fetched
  const picture = file.type.startsWith("image/")
  return (
    <a
      href={url}
      download={file.name}
      aria-label={t("Download {{name}}", { name: file.name })}
      className="mt-2 block w-fit max-w-full overflow-hidden rounded-xl bg-muted shadow-soft hover:shadow-raised focus-visible:outline-ring"
    >
      {picture && url && (
        // A file from this workspace, at an address only this page has.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="max-h-40 max-w-full object-contain" />
      )}
      <span className="flex items-center gap-2 px-3 py-2 text-xs font-medium">
        <FileTextIcon className="size-4 shrink-0" />
        <span className="truncate">{file.name}</span>
        <span className="text-muted-foreground">{fileSize(file.size)}</span>
        <DownloadIcon className="size-3.5 shrink-0" />
      </span>
    </a>
  )
}
