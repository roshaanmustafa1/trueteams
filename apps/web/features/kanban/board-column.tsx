import { Badge, CountBadge } from "@/components/ui/badge"
import { Reveal } from "@/components/ui/reveal"
import { memo, useEffect, useRef, useState } from "react"
import { autoScrollForElements } from "@atlaskit/pragmatic-drag-and-drop-auto-scroll/element"
import { dropTargetForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import type { Stage, Task } from "../dashboard/model"
import { ListMenu, RenameList } from "./list-menu"
import { QuickAdd } from "./quick-add"
import { TaskCard } from "./task-card"
import { formSpace } from "./use-flip"
import { useTranslation } from "react-i18next"

/** The list name's badge; a project's own lists use the primary colour. */
const badges: Record<string, string> = {
  "To do": "bg-solid-muted",
  "In progress": "bg-solid-info",
  "In review": "bg-solid-warning",
  Done: "bg-solid-success",
}
/** The column with an open new-card form. */
export type Editor = { stage: Stage } | null
type ColumnProps = {
  stage: Stage
  tasks: Task[]
  manual: boolean
  project: string
  owner: string
  archived: boolean
  /** Set when the viewer may rename or delete this list in that project. */
  listProject: string | undefined
  editor: Editor
  setEditor: (editor: Editor) => void
  closeEditor: () => void
  onDirty: () => void
  onSaved: () => void
}

/** The server cannot place a card beside one it does not know yet. */
const savedOnly = (task: Task | undefined) => (task?.unsaved ? undefined : task)

/** Lists are made anew for every change, so their cards are compared. */
function sameProps(before: ColumnProps, next: ColumnProps) {
  return (Object.keys(next) as (keyof ColumnProps)[]).every((key) =>
    key === "tasks"
      ? before.tasks.length === next.tasks.length &&
        before.tasks.every((task, index) => task === next.tasks[index])
      : before[key] === next[key]
  )
}

/** One list. It renders only when its own cards or settings change. */
export const BoardColumn = memo(function BoardColumn(props: ColumnProps) {
  const { t } = useTranslation()
  const { stage } = props
  const section = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!section.current) return
    return dropTargetForElements({
      element: section.current,
      canDrop: ({ source }) => typeof source.data.card === "string",
      getData: () => ({ stage }),
    })
  }, [stage])
  return (
    <section
      ref={section}
      data-stage={stage}
      aria-label={t(stage)}
      // As tall as the board, so that a card can also be dropped below a
      // short list.
      className="min-h-0 min-w-0"
    >
      <div
        data-list
        // As tall as its cards, up to the board's height; then it scrolls.
        className="flex max-h-full flex-col gap-2 rounded-2xl border border-transparent bg-column p-1.5 shadow-around *:first:shrink-0"
      >
        <ColumnContent {...props} />
      </div>
    </section>
  )
}, sameProps)

const ColumnContent = memo(function ColumnContent({
  stage,
  tasks,
  project,
  owner,
  archived,
  listProject,
  manual,
  editor,
  setEditor,
  closeEditor,
  onDirty,
  onSaved,
}: ColumnProps) {
  const { t } = useTranslation()
  const { data } = useWorkspace()
  const canAdd = !archived && data.projects.some((p) => !p.archived)
  const creating = editor?.stage === stage
  const [renaming, setRenaming] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  // A scrollbar that came and went with the form would make the cards narrower
  // and wider again, so a list that fits stays without one until it has closed.
  const [barless, setBarless] = useState(false)
  useEffect(() => {
    if (creating || !barless) return
    const closed = setTimeout(() => setBarless(false), 500)
    return () => clearTimeout(closed)
  }, [creating, barless])
  useEffect(() => {
    if (!list.current) return
    return autoScrollForElements({
      element: list.current,
      canScroll: ({ source }) => typeof source.data.card === "string",
      getAllowedAxis: () => "vertical",
    })
  }, [])
  function add() {
    const box = list.current
    setBarless(Boolean(box && box.scrollHeight <= box.clientHeight))
    setEditor({ stage })
  }
  return (
    <>
      {renaming && listProject ? (
        <RenameList
          name={stage}
          project={listProject}
          close={() => setRenaming(false)}
        />
      ) : (
        <div className="flex min-h-6 items-center gap-1.5 px-1 pt-0.5">
          <h2 className="min-w-0" title={t(stage)}>
            <Badge
              className={cn(
                "block max-w-full truncate text-white",
                badges[stage] ?? "bg-button"
              )}
            >
              {t(stage)}
            </Badge>
          </h2>
          <CountBadge>{tasks.length}</CountBadge>
          {!creating && (
            <Button
              id={"add-" + stage}
              size="xs"
              className="ms-auto h-6 text-[0.6875rem] [&_svg]:size-3"
              aria-label={t("Add new task in {{stage}}", { stage: t(stage) })}
              disabled={!canAdd}
              onClick={add}
            >
              <Plus />
              {t("Add card")}
            </Button>
          )}
          {listProject && (
            <ListMenu
              name={stage}
              project={listProject}
              onEdit={() => setRenaming(true)}
            />
          )}
        </div>
      )}
      {/* It reaches the list's edges and brings the padding itself, so card rings
          and shadows are not clipped and the space is 6px on every side. A list
          down to the bottom of the screen ends above the messaging buttons. */}
      <div
        ref={list}
        className={cn(
          "column-scroll -m-1.5 min-h-0 flex-1 space-y-3 overflow-x-hidden overflow-y-auto rounded-b-[inherit] p-1.5 pb-[calc(0.375rem+var(--gap,0px))] data-full:pb-[calc(3.5rem+var(--gap,0px))] [&::-webkit-scrollbar-track]:mb-1.5",
          barless && "[scrollbar-width:none]"
        )}
      >
        <Reveal open={creating} id={formSpace(stage)}>
          {/* Padding, not a margin: the wrapper around the reveal has no box
              to take one, so the first card would touch the form. */}
          <div className="pb-3">
            <QuickAdd
              stage={stage}
              project={project}
              owner={owner}
              close={closeEditor}
              onDirty={onDirty}
              onSaved={onSaved}
            />
          </div>
        </Reveal>
        {tasks.map((task, index) => (
          <TaskCard
            key={task.id}
            task={task}
            manual={manual}
            before={savedOnly(tasks[index - 1])}
            after={savedOnly(tasks[index + 1])}
            since={
              data.timer?.task === task.id ? data.timer.started : undefined
            }
          />
        ))}
        {!tasks.length && (
          <Reveal open={!creating}>
            <p className="rounded-card border border-dashed border-input/60 py-5 text-center text-xs text-muted-foreground in-data-gap:hidden">
              {t("No cards")}
            </p>
          </Reveal>
        )}
      </div>
    </>
  )
}, sameProps)
