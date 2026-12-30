import { Monogram } from "@/components/logo"
import {
  Activity,
  Bug,
  ChartColumn,
  Columns2,
  FileText,
  FolderKanban,
  LogOut,
  Users,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ThemeIcon } from "@/components/theme-icon"
import { SideHint } from "@/components/ui/side-hint"
import { useThemeToggle } from "@/hooks/use-theme-toggle"
import { cn } from "@/lib/utils"
import { connected, signOut } from "../../api/client"
import { useWorkspace } from "../context"
import { useTranslation } from "react-i18next"

const navigation = [
  ["Kanban board", Columns2],
  ["Reports", ChartColumn],
  ["Documents", FileText],
  ["QA", Bug],
  ["Activity", Activity],
  ["Team", Users],
  ["Projects", FolderKanban],
] as const
// Opened from the tabs above the tasks, so the task icon stays lit for them.
const taskTabs = ["Time", "Calendar", "Deadlines"]
// Round buttons that float on the page: the rail has no background of its own.
const item =
  "grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border bg-card text-navigation-muted shadow-xs transition-colors hover:border-primary/40 hover:text-navigation-foreground focus-visible:outline-ring"
const active =
  "border-primary bg-primary bg-(image:--primary-image) bg-origin-border text-primary-foreground hover:text-primary-foreground"

export function Rail({ close }: { close: () => void }) {
  const { t } = useTranslation()
  const { data, workspaces, switchTo, navigate, view } = useWorkspace()
  const toggleTheme = useThemeToggle()
  const current =
    typeof view === "object" || taskTabs.includes(view) ? "Kanban board" : view
  return (
    <div className="flex h-full w-16 shrink-0 [scrollbar-width:none] flex-col items-center gap-4 overflow-y-auto py-1.5 lg:w-11">
      <DropdownMenu>
        <SideHint label={data.workspace.name}>
          <DropdownMenuTrigger
            aria-label={t("Workspace: {{name}}", { name: data.workspace.name })}
            className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border bg-card shadow-xs focus-visible:outline-ring dark:bg-white/10"
          >
            <Monogram className="size-6" />
          </DropdownMenuTrigger>
        </SideHint>
        <DropdownMenuContent>
          <DropdownMenuRadioGroup
            aria-label={t("Switch workspace")}
            value={data.workspace.id}
            onValueChange={(id) => {
              close()
              switchTo(id)
            }}
          >
            {workspaces.map((w) => (
              <DropdownMenuRadioItem key={w.id} value={w.id}>
                {w.name}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuItem
            onClick={() => {
              close()
              navigate("Settings")
            }}
          >
            {t("New or manage workspaces")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <nav
        aria-label={t("Workspace")}
        className="grid justify-items-center gap-2"
      >
        {navigation.map(([label, Icon]) => (
          <SideHint key={label} label={t(label)}>
            <button
              type="button"
              aria-label={t(label)}
              aria-current={current === label ? "page" : undefined}
              className={cn(item, current === label && active)}
              onClick={() => {
                close()
                navigate(label)
              }}
            >
              <Icon className="size-4.5" />
            </button>
          </SideHint>
        ))}
      </nav>
      <div className="mt-auto grid justify-items-center gap-2">
        <SideHint label={t("Switch between light and dark")}>
          <button
            type="button"
            aria-label={t("Switch between light and dark")}
            className={item}
            onClick={toggleTheme}
          >
            <ThemeIcon className="size-4.5" />
          </button>
        </SideHint>
        {connected && (
          <SideHint label={t("Sign out")}>
            <button
              type="button"
              aria-label={t("Sign out")}
              className={item}
              onClick={() => signOut()}
            >
              <LogOut className="size-4.5" />
            </button>
          </SideHint>
        )}
      </div>
    </div>
  )
}
