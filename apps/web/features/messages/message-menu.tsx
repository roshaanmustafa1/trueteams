import { memo, useRef } from "react"
import { useTranslation } from "react-i18next"
import {
  EllipsisIcon,
  PencilIcon,
  Trash2Icon,
} from "@/components/icons/hover-icons"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { iconButton } from "./styles"

/** What can be done with one message. Memoized: a chat shows up to 200. */
export const MessageMenu = memo(function MessageMenu({
  id,
  own,
  editable,
  onEdit,
  onDelete,
}: {
  id: string
  /** Sent by the viewer, who alone can change it for everyone. */
  own: boolean
  /** It has words of its own, not only a file. */
  editable: boolean
  onEdit: (id: string) => void
  onDelete: (id: string, everyone: boolean) => void
}) {
  const { t } = useTranslation()
  const editing = useRef(false)
  return (
    <DropdownMenu
      // A closing menu takes the focus back, so editing starts after it.
      onOpenChangeComplete={(open) => {
        if (open || !editing.current) return
        editing.current = false
        onEdit(id)
      }}
    >
      <DropdownMenuTrigger
        aria-label={t("Message options")}
        className={cn(
          iconButton,
          "size-7 self-center opacity-0 group-hover/message:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100 touch:opacity-100"
        )}
      >
        <EllipsisIcon className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align={own ? "end" : "start"}>
        {own && editable && (
          <DropdownMenuItem
            onClick={() => {
              editing.current = true
            }}
          >
            <span className="flex items-center gap-2">
              <PencilIcon className="size-4" aria-hidden />
              {t("Edit")}
            </span>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => onDelete(id, false)}>
          <span className="flex items-center gap-2">
            <Trash2Icon className="size-4" aria-hidden />
            {t("Delete for me")}
          </span>
        </DropdownMenuItem>
        {own && (
          <DropdownMenuItem onClick={() => onDelete(id, true)}>
            <span className="flex items-center gap-2 text-destructive">
              <Trash2Icon className="size-4" aria-hidden />
              {t("Delete for everyone")}
            </span>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
})
