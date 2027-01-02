import { DownloadIcon, FileTextIcon } from "@/components/icons/hover-icons"
import { useCallback } from "react"
import { useObjectUrl } from "@/hooks/use-object-url"
import { fileSize } from "@/lib/files"
import { messagesProvider, type Message } from "./data"
import { useTranslation } from "react-i18next"

/** An image shown in the chat, or a file to download. */
export function Attachment({
  workspace,
  message,
  local,
}: {
  workspace: string
  message: Message
  /** The file itself, when it was sent from here. */
  local?: File | undefined
}) {
  const { t } = useTranslation()
  const file = message.attachment!
  const image = file.type.startsWith("image/")
  const id = message.id
  const load = useCallback(
    async () => local ?? messagesProvider.file(workspace, id),
    [workspace, id, local]
  )
  const { url, failed } = useObjectUrl(load)

  if (failed)
    return (
      <p className="text-xs text-destructive">
        {t("Could not load")} {file.name}.
      </p>
    )
  return (
    <a
      href={url}
      download={file.name}
      className="mt-1 block w-fit max-w-full rounded-xl bg-card shadow-soft focus-visible:outline-ring"
    >
      {image && url ? (
        // A blob address, which the Next image loader cannot fetch.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={file.name}
          className="max-h-48 max-w-full rounded-xl object-contain"
        />
      ) : (
        <span className="flex items-center gap-2 px-3 py-2 text-sm">
          <FileTextIcon className="size-5 shrink-0" />
          <span className="min-w-0">
            <span className="block truncate font-medium">{file.name}</span>
            <span className="block text-xs text-muted-foreground">
              {fileSize(file.size)}
            </span>
          </span>
          <DownloadIcon className="size-4 shrink-0" />
        </span>
      )}
    </a>
  )
}
