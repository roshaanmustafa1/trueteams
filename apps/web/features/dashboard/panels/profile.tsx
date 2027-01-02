import Link from "next/link"
import { PopoverClose } from "@/components/ui/popover"
import { SunMoon } from "lucide-react"
import {
  ChevronRightIcon,
  LogOutIcon,
  SettingsIcon,
} from "@/components/icons/hover-icons"
import { ThemeToggle } from "@/components/theme-toggle"
import { connected, signOut } from "../../api/client"
import { useWorkspace } from "../context"
import { roleName } from "../modules"
import { PersonHeader } from "../person-header"
import { useTranslation } from "react-i18next"

const row =
  "flex w-full cursor-pointer items-center gap-3 rounded-option px-3 py-2.5 text-start text-sm font-medium hover:bg-muted focus-visible:outline-ring"

export function Profile() {
  const { t } = useTranslation()
  const { data, navigate } = useWorkspace()
  const { viewer } = data
  return (
    <div>
      <PersonHeader
        member={viewer}
        detail={data.workspace.name}
        badge={t(roleName(viewer.role))}
      />
      <div className="border-t p-2">
        <PopoverClose className={row} onClick={() => navigate("Settings")}>
          <SettingsIcon className="size-4 text-muted-foreground" />
          <span className="me-auto">{t("Account settings")}</span>
          <ChevronRightIcon className="size-4 text-muted-foreground" />
        </PopoverClose>
        <div className="flex items-center gap-3 px-3 py-1 text-sm font-medium">
          <SunMoon className="size-4 text-muted-foreground" aria-hidden />
          <span className="me-auto">{t("Appearance")}</span>
          <ThemeToggle className="rounded-full" />
        </div>
      </div>
      <div className="border-t p-2">
        {connected ? (
          <button
            type="button"
            className={row + " text-destructive hover:bg-destructive/10"}
            onClick={() => signOut()}
          >
            <LogOutIcon className="size-4" />
            {t("Sign out")}
          </button>
        ) : (
          <Link href="/sign-in" className={row + " text-primary"}>
            <LogOutIcon className="size-4" />
            {t("Preview account screens")}
          </Link>
        )}
      </div>
    </div>
  )
}
