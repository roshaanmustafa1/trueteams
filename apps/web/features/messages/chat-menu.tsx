import {
  type HoverIcon,
  ArchiveIcon,
  BellOffIcon,
  MailOpenIcon,
  EllipsisIcon,
  StarIcon,
  Trash2Icon,
} from "@/components/icons/hover-icons"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useConfirm } from "@/components/ui/confirm"
import { cn } from "@/lib/utils"
import type { Chat } from "./data"
import type { ChatPrefs } from "./prefs"
import { useTranslation } from "react-i18next"

function Label({ icon: Icon, text }: { icon: HoverIcon; text: string }) {
  return (
    <span className="flex items-center gap-2">
      <Icon className="size-4" aria-hidden />
      {text}
    </span>
  )
}

/** What can be done with one conversation. */
export function ChatMenu({
  chat,
  name,
  prefs,
  unread,
  lastTime,
  onCleared,
  className,
}: {
  chat: Chat
  name: string
  prefs: ChatPrefs
  unread: boolean
  /** The newest message, which deleting hides along with everything older. */
  lastTime: number | undefined
  /** Closes the chat if it is open. */
  onCleared: () => void
  className?: string
}) {
  const { t } = useTranslation()
  const [confirm, confirmDialog] = useConfirm()
  const flags = prefs.flags(chat)
  const toggle = (name: "starred" | "muted" | "archived") =>
    prefs.change(chat, (old) => ({ ...old, [name]: !old[name] }))
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={t("Options for {{name}}", { name })}
          className={cn(
            "grid size-8 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-muted focus-visible:outline-ring",
            className
          )}
        >
          <EllipsisIcon className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem
            onClick={() => {
              if (unread && lastTime !== undefined) prefs.seen(chat, lastTime)
              else {
                // An open chat would mark itself read again at once.
                onCleared()
                prefs.change(chat, (old) => ({ ...old, unread: true }))
              }
            }}
          >
            <Label
              icon={MailOpenIcon}
              text={unread ? t("Mark as read") : t("Mark as unread")}
            />
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => toggle("starred")}>
            <Label
              icon={StarIcon}
              text={flags.starred ? t("Remove star") : t("Star")}
            />
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => toggle("muted")}>
            <Label
              icon={BellOffIcon}
              text={flags.muted ? t("Unmute") : t("Mute")}
            />
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => toggle("archived")}>
            <Label
              icon={ArchiveIcon}
              text={flags.archived ? t("Move out of archive") : t("Archive")}
            />
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={lastTime === undefined}
            onClick={async () => {
              const yes = await confirm({
                title: t(
                  "Delete this conversation for you? Others keep their copy."
                ),
                action: t("Delete"),
              })
              if (!yes) return
              prefs.change(chat, (old) => ({
                ...old,
                unread: false,
                cleared: lastTime!,
              }))
              onCleared()
            }}
          >
            <Label icon={Trash2Icon} text={t("Delete conversation")} />
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {confirmDialog}
    </>
  )
}
