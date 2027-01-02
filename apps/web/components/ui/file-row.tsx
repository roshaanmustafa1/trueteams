import { FileText, Image as ImageIcon } from "lucide-react"
import { XIcon } from "@/components/icons/hover-icons"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { fileSize } from "@/lib/files"
import { cn } from "@/lib/utils"
import { Button } from "./button"

/** One file: a small picture or icon, its name and size, then its controls. */
export function FileRow({
  file,
  onRemove,
  disabled = false,
  className,
  nested,
  children,
}: {
  file: { name: string; type: string; size: number; url?: string | undefined }
  onRemove?: () => void
  disabled?: boolean
  className?: string
  /** Inside a field or card, which is less round than the row on its own. */
  nested?: boolean
  /** Other controls, before the remove button. */
  children?: ReactNode
}) {
  const { t } = useTranslation()
  const image = file.type.startsWith("image/")
  const Icon = image ? ImageIcon : FileText
  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-2 rounded-xl border border-transparent bg-card py-1 ps-2.5 pe-1 text-xs shadow-soft",
        nested && "rounded-sm",
        className
      )}
    >
      {/* Only inline images: a remote address could track who views it. */}
      {image && file.url?.startsWith("data:image/") ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={file.url}
          alt=""
          className={cn(
            "-ms-1.5 size-7 shrink-0 rounded-lg object-cover",
            nested && "rounded-xs"
          )}
        />
      ) : (
        <Icon className="size-3.5 shrink-0" aria-hidden />
      )}
      <span className="min-w-0 flex-1 truncate">{file.name}</span>
      <span className="shrink-0 text-muted-foreground">
        {fileSize(file.size)}
      </span>
      {children}
      {onRemove && (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={t("Remove {{name}}", { name: file.name })}
          disabled={disabled}
          onClick={onRemove}
        >
          <XIcon className="size-3.5" />
        </Button>
      )}
    </div>
  )
}
