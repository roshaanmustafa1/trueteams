"use client"
import { useConfirm } from "@/components/ui/confirm"
import { Reveal } from "@/components/ui/reveal"
import { useRef, useState, useEffect } from "react"
import { useStable } from "@/hooks/use-stable"
import { useWorkspace } from "../dashboard/context"
import { canChangeList, stagesOf } from "../dashboard/model"
import { canManage } from "../dashboard/modules"
import { BoardColumn, type Editor } from "./board-column"
import { BoardToolbar } from "./board-toolbar"
import { BoardDrag } from "./board-drag"
import { AddList } from "./add-list"
import { activeFilters, filterTasks, type Filters } from "./filters"
import { useTranslation } from "react-i18next"
import { pageMutedText } from "../dashboard/layout/background"
import { cn } from "@/lib/utils"

export function KanbanBoard({
  project,
  archived = false,
  filtering,
  filters,
  onFilters,
}: {
  /** The project shown; none only while the workspace has no active one. */
  project: string | undefined
  archived?: boolean | undefined
  filtering: boolean
  filters: Filters
  onFilters: (filters: Filters) => void
}) {
  const { t: tr } = useTranslation()
  const { data, newCards, starting } = useWorkspace()
  const [editor, setEditor] = useState<Editor>(
    starting ? { stage: "To do" } : null
  )
  const [dirty, setDirty] = useState(false)
  const [confirm, confirmDialog] = useConfirm()
  const board = useRef<HTMLDivElement>(null)
  const applied = { ...filters, project: project ?? "" }
  const tasks = filterTasks([...newCards, ...data.tasks], applied)
  const shown = data.projects.find((p) => p.id === project)
  const stages = stagesOf(shown)
  const adds = shown && canManage(data.viewer.role) && !archived
  // Applied filters stay on screen, so cards are never hidden without a reason.
  // The member alone does not count: the team avatars show who is selected.
  const filtered = activeFilters({ ...filters, owner: "" }) > 0
  const manual = filters.sort === "Manual"
  /** The project, when this list is its own and the viewer may change it. */
  const listProject = (stage: string) =>
    !archived &&
    shown?.lists?.includes(stage) &&
    canChangeList(data.viewer, shown, stage)
      ? shown.id
      : undefined
  // The board reaches the bottom of the screen, 5px short of its edge. Its
  // lists fill it, and give way to the sideways bar only when there is one. What
  // is above it changes with the filters and the window, so it is measured.
  useEffect(() => {
    const element = board.current
    const page = element?.closest("main")
    if (!element || !page) return
    function fit() {
      if (!element) return
      // offsetTop, unlike the box on screen, ignores entry animations.
      let top = 0
      for (
        let node: HTMLElement | null = element;
        node;
        node = node.offsetParent as HTMLElement | null
      )
        top += node.offsetTop
      element.style.height = "calc(100svh - " + (top + 5) + "px)"
    }
    const watcher = new ResizeObserver(fit)
    watcher.observe(page)
    return () => watcher.disconnect()
  }, [])
  const openEditor = useStable(async (next: Editor) => {
    if (editor?.stage === next?.stage) return
    if (
      dirty &&
      !(await confirm({
        title: tr("Discard the unsaved card changes?"),
        action: tr("Discard"),
        cancel: tr("Keep editing"),
      }))
    )
      return
    setDirty(false)
    setEditor(next)
  })
  const closeEditor = useStable(() => {
    if (!editor) return
    const add = "add-" + editor.stage
    setDirty(false)
    setEditor(null)
    // Scrolling to it would jerk the board while the form is closing.
    requestAnimationFrame(() =>
      document.getElementById(add)?.focus({ preventScroll: true })
    )
  })
  const markDirty = useStable(() => setDirty(true))
  const markSaved = useStable(() => setDirty(false))
  return (
    <>
      <p id="board-status" role="status" className="sr-only" />
      <p role="status" className="sr-only">
        {tr("cardsShown", { count: tasks.length })}
      </p>
      <Reveal open={filtering || filtered} className="mb-2.5">
        <BoardToolbar filters={filters} onChange={onFilters} fixedProject />
      </Reveal>
      {!manual && (
        <p className={cn("text-xs text-muted-foreground", pageMutedText)}>
          {tr(
            "Cards are sorted by {{sort}}. Select Manual to reorder within a column.",
            { sort: tr(filters.sort) }
          )}
        </p>
      )}
      <BoardDrag board={board}>
        <div
          ref={board}
          // relative keeps absolutely positioned labels inside the scroller.
          // No margin below: the parent spaces its children, and there are
          // hidden ones after the board. The padding shows the lists' shadows,
          // which the scroller would cut off; the margins keep them in place.
          className="board-scroll stagger relative -mx-2.5 -mt-2 !mb-0 grid min-h-80 grid-flow-col grid-rows-[minmax(0,1fr)] gap-2.5 overflow-x-auto px-2.5 pt-2 pb-1.5 [&::-webkit-scrollbar-track]:mx-2.5"
          // Every list is 320px, or the whole board on a narrower phone.
          // Those that do not fit scroll sideways.
          style={{
            gridTemplateColumns:
              "repeat(" +
              stages.length +
              ", min(320px, 100%))" +
              (adds ? " auto" : ""),
          }}
          role="region"
          aria-label={tr("Task board")}
          tabIndex={0}
        >
          {stages.map((stage) => (
            <BoardColumn
              key={stage}
              stage={stage}
              tasks={tasks.filter((t) => t.stage === stage)}
              project={applied.project}
              owner={applied.owner}
              archived={archived}
              listProject={listProject(stage)}
              manual={manual}
              editor={editor}
              setEditor={openEditor}
              closeEditor={closeEditor}
              onDirty={markDirty}
              onSaved={markSaved}
            />
          ))}
          {adds && <AddList project={shown.id} />}
        </div>
      </BoardDrag>
      {confirmDialog}
    </>
  )
}
