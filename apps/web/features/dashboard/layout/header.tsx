import { connected } from "../../api/client"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { AlertCount, Badge } from "@/components/ui/badge"
import { MenuIcon } from "@/components/icons/hover-icons"
import {
  BellIcon,
  SearchIcon,
  SettingsIcon,
} from "@/components/icons/hover-icons"
import { LanguageSwitcher } from "@/components/language-switcher"
import { Button } from "@/components/ui/button"
import { showPanel } from "../routing"
import { useShell } from "./shell"
import { Profile } from "../panels/profile"
import { cn } from "@/lib/utils"
import { Avatar } from "@/components/ui/avatar"
import { ProjectPicker } from "./project-picker"
import { ProjectSummary } from "./project-summary"
import { memo } from "react"
import { useTranslation } from "react-i18next"

/** A round button that floats on the page. */
const float = "size-9"

/** The one header of the app: the same on every page. */
export const Header = memo(function Header({
  showMenu,
  menuOpen,
}: {
  showMenu: () => void
  menuOpen: boolean
}) {
  const { t } = useTranslation()
  const shortcut = /Mac|iPhone|iPad/.test(navigator.userAgent)
    ? "⌘ K"
    : "Ctrl K"
  const { viewer, unread: count, navigate } = useShell()
  return (
    // Looks like it has no background. In light mode it repeats the page's own;
    // over a picture or the moving gradient of dark mode it blurs whatever scrolls below.
    <header className="sticky top-[5px] z-20 flex h-12 items-center gap-1.5 bg-background px-4 before:absolute before:inset-x-0 before:-top-[6px] before:h-[5px] before:bg-background in-data-[backdrop]:bg-transparent in-data-[backdrop]:before:bottom-0 in-data-[backdrop]:before:-z-10 in-data-[backdrop]:before:h-auto in-data-[backdrop]:before:bg-transparent in-data-[backdrop]:before:backdrop-blur-xl sm:gap-2 lg:pe-1 dark:bg-transparent dark:before:bottom-0 dark:before:-z-10 dark:before:h-auto dark:before:bg-transparent dark:before:backdrop-blur-xl">
      <Button
        variant="outline"
        size="icon-sm"
        className={cn(float, "lg:hidden")}
        aria-label={t("Open navigation")}
        aria-expanded={menuOpen}
        aria-controls={menuOpen ? "mobile-navigation" : undefined}
        onClick={showMenu}
      >
        <MenuIcon />
      </Button>
      <ProjectSummary />
      <button
        type="button"
        className="flex size-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-transparent bg-card text-xs text-muted-foreground shadow-soft transition-colors hover:bg-muted focus-visible:outline-ring sm:w-44 sm:justify-start sm:px-3 2xl:w-64"
        onClick={() => showPanel("search")}
        aria-label={t("Search workspace")}
      >
        <SearchIcon className="size-3.5" />
        <span className="hidden sm:inline">{t("Search")}</span>
        <kbd className="ms-auto hidden rounded-xs bg-muted px-1.5 text-[0.625rem] sm:inline">
          {shortcut}
        </kbd>
      </button>
      {!connected && <Badge>{t("Demo")}</Badge>}
      <ProjectPicker />
      <LanguageSwitcher className="ms-auto h-9 gap-1 px-3 text-xs [&_svg]:size-3.5" />
      <Button
        variant="outline"
        size="icon-sm"
        // Phones reach settings from the profile panel.
        className={cn(float, "max-sm:hidden")}
        aria-label={t("Workspace settings")}
        onClick={() => navigate("Settings")}
      >
        <SettingsIcon />
      </Button>
      <Button
        variant="outline"
        size="icon-sm"
        className={cn(float, "relative")}
        aria-label={t("Notifications, {{count}} unread", { count })}
        onClick={() => showPanel("notifications")}
      >
        <BellIcon />
        <AlertCount
          count={count}
          className="absolute -end-1 -top-1 ring-2 ring-background"
        />
      </Button>
      {/* A panel under the avatar, leaving the page usable behind it. */}
      <Popover>
        <PopoverTrigger
          className="flex cursor-pointer items-center gap-2 rounded-full text-sm font-medium focus-visible:outline-ring"
          aria-label={t("Profile, {{name}}", { name: viewer.name })}
        >
          <Avatar member={viewer} className="size-9 text-xs" />
        </PopoverTrigger>
        <PopoverContent align="end">
          <Profile />
        </PopoverContent>
      </Popover>
    </header>
  )
})
