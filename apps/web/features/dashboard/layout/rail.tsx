import Link from "next/link"
import { Monogram } from "@/components/logo"
import {
  ActivityIcon,
  BugIcon,
  ChartColumnIcon,
  ColumnsIcon,
  FileTextIcon,
  FolderKanbanIcon,
  LayersIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  UsersIcon,
} from "@/components/icons/hover-icons"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { JellyItem, JellyStack } from "@/components/react-bits/jelly-stack"
import { AlertCount } from "@/components/ui/badge"
import { ThemeIcon } from "@/components/theme-icon"
import { Tooltip } from "@/components/ui/tooltip"
import { useThemeToggle } from "@/hooks/use-theme-toggle"
import { cn } from "@/lib/utils"
import { connected, signOut } from "../../api/client"
import { useWorkspace } from "../context"
import { useShell } from "./shell"
import { memo, type MouseEventHandler, type ReactNode } from "react"
import { useTranslation } from "react-i18next"

const navigation = [
  ["Overview", LayoutDashboardIcon],
  ["Kanban board", ColumnsIcon],
  ["Reports", ChartColumnIcon],
  ["Documents", FileTextIcon],
  ["QA", BugIcon],
  ["Activity", ActivityIcon],
  ["Team", UsersIcon],
  ["Projects", FolderKanbanIcon],
] as const
// Round buttons, each with a surface of its own: the sidebar has none.
const item =
  "flex shrink-0 cursor-pointer items-center rounded-full border border-transparent bg-card text-navigation-muted shadow-soft transition-colors focus-visible:outline-ring"
const active =
  "border-button bg-button bg-(image:--primary-image) bg-origin-border text-button-foreground"
// Hovered or focused by keyboard, a button has the colours of the open page.
const pill =
  "group/rail pointer-events-auto relative h-9 w-max justify-self-start p-[3px] motion-safe:active:scale-97 hover:border-button hover:bg-button hover:bg-(image:--primary-image) hover:bg-origin-border hover:text-button-foreground focus-visible:border-button focus-visible:bg-button focus-visible:bg-(image:--primary-image) focus-visible:bg-origin-border focus-visible:text-button-foreground"

/** One control of the rail: an icon that opens into a pill with its name, or
 * with its name always beside it. */
function RailButton({
  label,
  labels,
  current = false,
  count = 0,
  href,
  onClick,
  children,
}: {
  label: string
  labels: boolean
  current?: boolean
  /** What is new or waiting there. */
  count?: number | undefined
  /** Opens a page outside the workspace, as a link. */
  href?: string
  onClick: MouseEventHandler<HTMLElement>
  children: ReactNode
}) {
  const shared = {
    "aria-label": count ? label + ", " + count : label,
    className: cn(
      item,
      labels ? "h-11 w-full gap-3 px-3.5 text-sm font-medium" : pill,
      labels && !current && "hover:bg-muted hover:text-navigation-foreground",
      current && active
    ),
    onClick,
  }
  const content = labels ? (
    <>
      {children}
      <span className="truncate">{label}</span>
      <AlertCount count={count} className="ms-auto" />
    </>
  ) : (
    <>
      <span className="grid size-7 shrink-0 place-items-center rounded-full transition-colors group-hover/rail:bg-button-foreground group-hover/rail:text-button group-focus-visible/rail:bg-button-foreground group-focus-visible/rail:text-button">
        {children}
      </span>
      {/* Slides open by CSS alone, so hovering renders nothing. */}
      <span className="grid grid-cols-[0fr] text-sm font-medium whitespace-nowrap opacity-0 group-hover/rail:grid-cols-[1fr] group-hover/rail:opacity-100 group-focus-visible/rail:grid-cols-[1fr] group-focus-visible/rail:opacity-100 motion-safe:transition-[grid-template-columns,opacity] motion-safe:duration-200 motion-safe:ease-out">
        <span className="overflow-hidden">
          <span className="ps-2 pe-3">{label}</span>
        </span>
      </span>
      {/* On the corner of the icon, and of the pill once it is open. */}
      <AlertCount
        count={count}
        className="absolute -end-1 -top-1 ring-2 ring-card"
      />
    </>
  )
  return href ? (
    <Link href={href} {...shared}>
      {content}
    </Link>
  ) : (
    <button
      type="button"
      aria-current={current ? "page" : undefined}
      {...shared}
    >
      {content}
    </button>
  )
}

/** Its own component, so only an open menu follows the workspace's changes. */
function WorkspaceMenu({ close }: { close: () => void }) {
  const { t } = useTranslation()
  const { data, workspaces, switchTo, navigate } = useWorkspace()
  return (
    <>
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
    </>
  )
}

/** The one sidebar of the app: the same on every page. */
export const Rail = memo(function Rail({
  close,
  current,
  labels = false,
}: {
  close: () => void
  /** The page that is open. */
  current: string
  /** Writes the names out, for touch screens, which have no hover. */
  labels?: boolean
}) {
  const { t } = useTranslation()
  const { workspace, counts, navigate } = useShell()
  const toggleTheme = useThemeToggle()
  const chosen = navigation.findIndex(([label]) => label === current)
  return (
    <div
      className={cn(
        "flex h-full shrink-0 [scrollbar-width:none] flex-col gap-4 overflow-y-auto py-1.5",
        // Wider than the sidebar, or scrolling would cut off an open button.
        // Only the buttons take the mouse; the rest lets it through.
        labels
          ? "w-60 items-center ps-3 pt-3"
          : "pointer-events-none w-80 items-start px-2"
      )}
    >
      <DropdownMenu>
        <Tooltip side="right" content={workspace}>
          <DropdownMenuTrigger
            aria-label={t("Workspace: {{name}}", { name: workspace })}
            className="pointer-events-auto grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-white shadow-soft focus-visible:outline-ring"
          >
            <Monogram className="size-6" />
          </DropdownMenuTrigger>
        </Tooltip>
        <DropdownMenuContent>
          <WorkspaceMenu close={close} />
        </DropdownMenuContent>
      </DropdownMenu>
      {labels && (
        <p className="-mt-2 max-w-full truncate text-sm font-semibold">
          {workspace}
        </p>
      )}
      <nav aria-label={t("Workspace")} className="grid w-full gap-2">
        <JellyStack>
          {navigation.map(([label, Icon], index) => {
            const button = (
              <RailButton
                key={label}
                label={t(label)}
                labels={labels}
                current={index === chosen}
                count={counts[label]}
                onClick={() => {
                  close()
                  navigate(label)
                }}
              >
                <Icon className="size-4.5 shrink-0" />
              </RailButton>
            )
            // With the names beside them there is no room to swell.
            return labels ? (
              button
            ) : (
              <JellyItem
                key={label}
                offset={chosen < 0 ? undefined : index - chosen}
              >
                {button}
              </JellyItem>
            )
          })}
        </JellyStack>
      </nav>
      <div className="mt-auto grid w-full gap-2">
        <RailButton
          label={t("Design system")}
          labels={labels}
          href="/design-system"
          onClick={close}
        >
          <LayersIcon className="size-4.5 shrink-0" />
        </RailButton>
        <RailButton label={t("Theme")} labels={labels} onClick={toggleTheme}>
          <ThemeIcon className="size-4.5 shrink-0" />
        </RailButton>
        {connected && (
          <RailButton
            label={t("Sign out")}
            labels={labels}
            onClick={() => signOut()}
          >
            <LogOutIcon className="size-4.5 shrink-0" />
          </RailButton>
        )}
      </div>
    </div>
  )
})
