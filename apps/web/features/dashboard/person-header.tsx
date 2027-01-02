import { XIcon } from "@/components/icons/hover-icons"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Avatar } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { PopoverClose, PopoverTitle } from "@/components/ui/popover"
import type { Member } from "./model"

/** The top of a person's popover: picture, name and role. */
export function PersonHeader({
  member,
  detail,
  badge,
}: {
  member: Pick<Member, "name" | "image">
  /** A line under the name. */
  detail?: string
  badge: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <>
      <div className="relative h-16 bg-linear-to-r from-primary/80 to-primary/30">
        <PopoverClose
          aria-label={t("Close dialog")}
          className="absolute end-3 top-3 grid size-7 cursor-pointer place-items-center rounded-full bg-card/90 hover:bg-card focus-visible:outline-ring"
        >
          <XIcon className="size-4" />
        </PopoverClose>
      </div>
      <div className="flex flex-col items-center px-5 pb-4 text-center">
        <Avatar
          member={member}
          className="relative -mt-8 size-16 text-xl shadow-raised ring-4 ring-popover"
        />
        <PopoverTitle className="mt-2 text-base font-semibold tracking-tight wrap-anywhere">
          {member.name}
        </PopoverTitle>
        {detail && (
          <p className="text-sm wrap-anywhere text-muted-foreground">
            {detail}
          </p>
        )}
        <Badge className="mt-1.5">{badge}</Badge>
      </div>
    </>
  )
}
