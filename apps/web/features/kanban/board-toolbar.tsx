import { Reveal } from "@/components/ui/reveal"
import { useState, type ReactNode } from "react"
import { ChevronDown, Filter, Search, X } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import { priorities, stagesOf } from "../dashboard/model"
import { Avatar } from "@/components/ui/avatar"
import { defaults, statuses, type Filters } from "./filters"
import { useTranslation } from "react-i18next"

// Borderless inside the bar, so the bar itself is the only outline.
const control =
  "h-8 rounded-full border-transparent font-medium hover:bg-muted sm:text-xs"
const dots = {
  High: "bg-red-500",
  Medium: "bg-amber-500",
  Low: "bg-slate-400",
}

/** One filter as a pill that opens a list; tinted while it narrows the board. */
function FilterMenu({
  label,
  all,
  value,
  options,
  onChange,
}: {
  label: string
  /** The choice that filters nothing. */
  all: string
  value: string
  options: { value: string; label: string; icon?: ReactNode }[]
  onChange: (value: string) => void
}) {
  const { t } = useTranslation()
  const chosen = options.find((o) => o.value === value)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={label + ": " + (chosen?.label ?? t(all))}
        className={cn(
          "flex h-8 max-w-56 cursor-pointer items-center gap-1.5 rounded-full border ps-3 pe-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring data-popup-open:bg-muted",
          chosen
            ? "border-primary/30 bg-primary/10 text-primary"
            : "border-border bg-card hover:bg-muted"
        )}
      >
        {chosen?.icon}
        <span className="truncate">{chosen?.label ?? t(all)}</span>
        <ChevronDown className="size-3.5 shrink-0 opacity-60" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {[{ value: "", label: t(all) }, ...options].map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              <span className="flex min-w-0 items-center gap-2">
                {"icon" in option && option.icon}
                <span className="truncate">{option.label}</span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function BoardToolbar({
  filters,
  onChange,
  table = false,
  fixedProject = false,
}: {
  filters: Filters
  onChange: (filters: Filters) => void
  /** Tables filter by status and sort from their column headers. */
  table?: boolean
  fixedProject?: boolean
}) {
  const { t } = useTranslation()
  const { data } = useWorkspace()
  const [expanded, setExpanded] = useState(false)
  const count = [
    filters.owner,
    filters.priority,
    filters.due,
    filters.stage,
  ].filter(Boolean).length
  const set = (name: keyof Filters) => (value: string) =>
    onChange({ ...filters, [name]: value })
  const changed =
    count > 0 || filters.status || filters.project || filters.query
  return (
    <div className="rounded-2xl border bg-card p-1 shadow-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="relative min-w-44 flex-1 sm:max-w-64">
          <Search
            aria-hidden
            className="pointer-events-none absolute start-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            aria-label={t("Search cards")}
            placeholder={t("Search cards")}
            className={cn(control, "bg-muted ps-8 font-normal")}
            value={filters.query}
            onChange={(event) => set("query")(event.target.value)}
          />
        </div>
        <span
          aria-hidden
          className="mx-0.5 hidden h-4 w-px bg-border sm:block"
        />
        {!fixedProject && (
          <FilterMenu
            label={t("Project")}
            all="All projects"
            value={filters.project}
            options={data.projects.map((p) => ({ value: p.id, label: p.name }))}
            onChange={set("project")}
          />
        )}
        {!table && (
          <FilterMenu
            label={t("Status")}
            all="All statuses"
            value={filters.status}
            options={statuses.map((x) => ({ value: x, label: t(x) }))}
            onChange={set("status")}
          />
        )}
        <Button
          variant="ghost"
          size="sm"
          className={expanded || count > 0 ? "bg-muted" : ""}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <Filter className="size-3.5" />
          {t("Filters")}
          {count > 0 && (
            <span className="grid size-4 place-items-center rounded-full bg-primary text-[0.625rem] leading-none text-primary-foreground">
              {count}
            </span>
          )}
        </Button>
        {changed && (
          <Button
            variant="ghost"
            size="sm"
            className="ms-auto text-muted-foreground"
            onClick={() => onChange(defaults)}
          >
            <X className="size-3.5" />
            {t("Reset")}
          </Button>
        )}
      </div>
      <Reveal open={expanded}>
        <div className="mt-1 flex flex-wrap gap-1.5 border-t pt-1">
          <FilterMenu
            label={t("Assignee")}
            all="All assignees"
            value={filters.owner}
            options={data.members.map((m) => ({
              value: m.id,
              label: m.name,
              icon: <Avatar member={m} className="size-5 text-[0.625rem]" />,
            }))}
            onChange={set("owner")}
          />
          {table && (
            <FilterMenu
              label={t("Status")}
              all="All statuses"
              value={filters.stage}
              options={stagesOf(...data.projects).map((x) => ({
                value: x,
                label: t(x),
              }))}
              onChange={set("stage")}
            />
          )}
          <FilterMenu
            label={t("Priority")}
            all="All priorities"
            value={filters.priority}
            options={priorities.map((x) => ({
              value: x,
              label: t(x),
              icon: <span className={cn("size-2 rounded-full", dots[x])} />,
            }))}
            onChange={set("priority")}
          />
          <FilterMenu
            label={t("Due date")}
            all="All dates"
            value={filters.due}
            options={["Overdue", "Today", "Next 7 days"].map((x) => ({
              value: x,
              label: t(x),
            }))}
            onChange={set("due")}
          />
        </div>
      </Reveal>
    </div>
  )
}
