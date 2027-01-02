import { Badge } from "@/components/ui/badge"
import { memo, useEffect, useRef, useState, type ReactNode } from "react"
import { draggable } from "@atlaskit/pragmatic-drag-and-drop/element/adapter"
import { disableNativeDragPreview } from "@atlaskit/pragmatic-drag-and-drop/utils/disable-native-drag-preview"
import {
  AlignLeft,
  Check,
  GripVertical,
  ListChecks,
  MessageSquare,
  Paperclip,
  Pencil,
  Trash2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useStable } from "@/hooks/use-stable"
import { useActions, useBasics, type TaskSection } from "../dashboard/context"
import { assigneesOf, daysLate, stagesOf, type Task } from "../dashboard/model"
import { MemberButton } from "../dashboard/member-button"
import { canManage } from "../dashboard/modules"
import { Avatar } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { useConfirm } from "@/components/ui/confirm"
import { deleteTaskQuestion } from "../tasks/confirm-delete"
import { CardTimer } from "../views/timer"
import { cardHelp } from "./drag-spot"
import { CardMenu } from "./card-menu"
import { DatePill, PriorityPill } from "./card-pills"
import { useTranslation } from "react-i18next"

type CardProps = {
  task: Task
  manual?: boolean
  before?: Task | undefined
  after?: Task | undefined
  /**
   * When the timer on this task was started, if it is running. Passed in, so
   * that starting or stopping it renders no other card.
   */
  since?: number | undefined
  /** The copy that follows the pointer while the card is dragged. */
  floating?: boolean
  /** Stands in for the title on the copy shown with the card's menu. */
  titleField?: ReactNode
}

/** An icon at the card's foot that opens the part of the task it stands for. */
function CardFact({
  title,
  className,
  onOpen,
  children,
}: {
  title: string
  className?: string | undefined
  onOpen: (() => void) | undefined
  children: ReactNode
}) {
  // The padding widens the target without moving the icon.
  const style = cn(
    "-mx-1 flex h-6 items-center gap-1 px-1 touch:h-8",
    className
  )
  if (!onOpen) return <span className={style}>{children}</span>
  return (
    <button
      type="button"
      title={title}
      onClick={onOpen}
      className={cn(
        style,
        "cursor-pointer rounded-md hover:bg-muted hover:text-primary focus-visible:outline-ring"
      )}
    >
      {children}
    </button>
  )
}

/**
 * Actions that fade in on hover, sliding out from the faces beside them. They
 * keep their room while hidden, so the faces never move.
 */
const slideIn =
  "translate-x-4 opacity-0 rtl:-translate-x-4 group-hover:translate-x-0 group-hover:opacity-100 motion-safe:transition-[translate,opacity] motion-safe:duration-200 motion-safe:ease-out touch:translate-x-0! touch:opacity-100"

/**
 * What the card shows. Apart from the card, which the drag library renders
 * whenever any card is dragged over another list.
 */
const CardBody = memo(function CardBody({
  task,
  since,
  floating,
  titleField,
  onDelete,
}: Required<Pick<CardProps, "task" | "floating">> & {
  since: number | undefined
  titleField: ReactNode
  onDelete: () => void
}) {
  const { t } = useTranslation()
  const { open } = useActions()
  const { members, viewer } = useBasics()
  const assigned = assigneesOf(task)
  const people = members.filter((m) => assigned.includes(m.id))
  const running = since !== undefined
  const checked = task.subtasks.filter((s) => s.done).length
  const comments = t("commentCount", { count: task.comments.length })
  // The copies shown while dragging or under the menu only look like the card.
  const opens = (section: TaskSection) =>
    floating ? undefined : () => open({ id: task.id, section })
  return (
    <div className="space-y-1.5 p-2.5">
      <div className="flex flex-wrap items-center gap-1.5 pe-6 text-[10px] touch:pe-16">
        {task.done && (
          <Badge
            tone="success"
            className="grid size-4.5 place-items-center p-0"
            title={t("Done")}
          >
            <Check className="size-3" strokeWidth={3} aria-hidden />
            <span className="sr-only">{t("Done")}</span>
          </Badge>
        )}
        <PriorityPill priority={task.priority} />
        <DatePill
          start={task.start}
          due={task.due}
          done={task.done}
          lateBy={daysLate(task)}
        />
      </div>
      {titleField ?? (
        <button
          type="button"
          className="block w-full cursor-pointer pe-6 text-start text-[0.8125rem] leading-snug font-medium wrap-anywhere hover:text-primary data-done:text-muted-foreground data-done:line-through"
          data-done={task.done || undefined}
          onClick={() => open(task)}
        >
          {task.title}
        </button>
      )}
      <div className="flex min-h-6 flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] text-muted-foreground">
        {task.description && (
          <CardFact
            title={t("Has a description")}
            onOpen={opens("description")}
          >
            <AlignLeft className="size-3.5" aria-hidden />
            <span className="sr-only">{t("Has a description")}</span>
          </CardFact>
        )}
        {task.subtasks.length > 0 && (
          <CardFact
            title={t("Checklist")}
            onOpen={opens("checklist")}
            className={
              checked === task.subtasks.length ? "text-success" : undefined
            }
          >
            <ListChecks className="size-3.5" aria-hidden />
            <span className="sr-only">{t("Checklist")} </span>
            {checked}/{task.subtasks.length}
          </CardFact>
        )}
        {!!task.attachments?.length && (
          <CardFact
            title={t("fileCount", { count: task.attachments.length })}
            onOpen={opens("files")}
          >
            <Paperclip className="size-3.5" aria-hidden />
            <span aria-hidden>{task.attachments.length}</span>
            <span className="sr-only">
              {task.attachments.length} {t("files")}
            </span>
          </CardFact>
        )}
        {task.comments.length > 0 && (
          <CardFact title={comments} onOpen={opens("comments")}>
            <MessageSquare className="size-3.5" aria-hidden />
            <span aria-hidden>{task.comments.length}</span>
            <span className="sr-only">{comments}</span>
          </CardFact>
        )}
        <span className="ms-auto flex items-center gap-1">
          {(!task.done || running) && (
            <span
              className={cn(
                !running && slideIn,
                "focus-within:translate-x-0 focus-within:opacity-100"
              )}
            >
              <CardTimer taskId={task.id} title={task.title} since={since} />
            </span>
          )}
          {!titleField && !floating && canManage(viewer.role) && (
            <button
              type="button"
              aria-label={t("Delete {{name}}", { name: task.title })}
              title={t("Delete task")}
              // A press here must not start dragging the card.
              onPointerDown={(event) => event.stopPropagation()}
              onClick={onDelete}
              className={cn(
                slideIn,
                "grid size-6 cursor-pointer place-items-center rounded-full text-destructive hover:bg-destructive/10 focus-visible:translate-x-0 focus-visible:opacity-100 focus-visible:outline-ring touch:size-8"
              )}
            >
              <Trash2 className="size-3.5" />
            </button>
          )}
          {/* Above the actions, which slide out from behind the faces. */}
          <span className="relative flex -space-x-1.5">
            {people.map((person) => (
              <span
                key={person.id}
                className="flex rounded-full ring-2 ring-task"
              >
                {floating ? (
                  <Avatar
                    member={person}
                    className="size-6 text-[10px] touch:size-7"
                  />
                ) : (
                  <MemberButton
                    member={person}
                    className="size-6 text-[10px] touch:size-7"
                  />
                )}
              </span>
            ))}
          </span>
        </span>
      </div>
    </div>
  )
})

/**
 * One card. The board has many, so it reads only what seldom changes and
 * renders again just for its own task or neighbours.
 */
export const TaskCard = memo(function TaskCard({
  task,
  manual,
  before,
  after,
  since,
  floating = false,
  titleField,
}: CardProps) {
  const { t } = useTranslation()
  const { save, notify, retryCard, removeUnsaved } = useActions()
  const { projects } = useBasics()
  const [confirm, confirmDialog] = useConfirm()
  const article = useRef<HTMLElement>(null)
  useEffect(() => {
    if (floating || !article.current) return
    return draggable({
      element: article.current,
      getInitialData: () => ({ card: task.id }),
      // The board draws the card under the pointer itself.
      onGenerateDragPreview: disableNativeDragPreview,
    })
  }, [floating, task.id])
  // Set while the card's menu is open, to where the card was.
  const [menu, setMenu] = useState<DOMRect | null>(null)
  function openMenu(element: Element) {
    const card = element.closest("article")
    if (card) setMenu(card.getBoundingClientRect())
  }
  const { unsaved } = task
  const stages = stagesOf(projects.find((p) => p.id === task.project))
  const remove = useStable(async () => {
    if (await confirm(deleteTaskQuestion(task.title)))
      void save({ type: "delete-task", id: task.id })
  })
  async function moveWithKeyboard(
    event: React.KeyboardEvent<HTMLButtonElement>
  ) {
    const { key } = event
    if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(key))
      return
    event.preventDefault()
    if (event.repeat) return
    const horizontal = key === "ArrowRight" || key === "ArrowLeft"
    // Columns run right to left in Arabic, so the arrows swap.
    const forward = document.dir === "rtl" ? "ArrowLeft" : "ArrowRight"
    const stage = horizontal
      ? stages[stages.indexOf(task.stage) + (key === forward ? 1 : -1)]
      : task.stage
    const anchor = key === "ArrowDown" ? after : before
    if (!stage || (!horizontal && (!manual || !anchor))) return
    const error = await save({
      type: "move",
      id: task.id,
      stage,
      ...(!horizontal && anchor
        ? { anchor: anchor.id, after: key === "ArrowDown" }
        : {}),
    })
    if (!error) {
      const title = horizontal
        ? t("Moved to {{stage}}", { stage: t(stage) })
        : t("Card reordered")
      notify(title, task.title)
      const status = document.getElementById("board-status")
      if (status) status.textContent = title + ": " + task.title
      requestAnimationFrame(() =>
        document.getElementById("handle-" + task.id)?.focus()
      )
    }
  }
  return (
    <div
      data-card={floating ? undefined : task.id}
      data-unsaved={unsaved ? "" : undefined}
      // Off the list while it is dragged, but still on the page: the browser
      // ends a drag when the element it started from is gone.
      className="rounded-card data-lifted:pointer-events-none data-lifted:absolute data-lifted:start-0 data-lifted:top-0 data-lifted:opacity-0"
    >
      <article
        ref={article}
        // Nothing can be done with a card the server does not know yet.
        inert={Boolean(unsaved)}
        aria-busy={unsaved === "saving"}
        // Right click, or the menu key while the card has focus.
        onContextMenu={(event) => {
          if (floating) return
          event.preventDefault()
          openMenu(event.currentTarget)
        }}
        className={cn(
          "group relative cursor-grab rounded-card border border-transparent bg-task text-card-foreground shadow-even transition-[border-color,box-shadow] duration-200 select-none hover:shadow-even-raised",
          unsaved && "opacity-70",
          floating &&
            (titleField ? "shadow-raised" : "cursor-grabbing shadow-raised"),
          since !== undefined && "border-primary ring-2 ring-primary/40"
        )}
      >
        <CardBody
          task={task}
          since={since}
          floating={floating}
          titleField={titleField}
          onDelete={remove}
        />
        <button
          type="button"
          aria-roledescription="draggable"
          aria-describedby={cardHelp}
          id={floating ? undefined : "handle-" + task.id}
          onKeyDown={moveWithKeyboard}
          aria-label={t("Move {{name}}", { name: task.title })}
          // Hidden with a mouse, which drags the card itself. Keyboard and
          // touch users still need it to move a card.
          className="pointer-events-none absolute end-8 top-1.5 grid size-6 cursor-grab touch-none place-items-center rounded-md bg-task text-muted-foreground opacity-0 focus-visible:opacity-100 touch:pointer-events-auto touch:end-9.5 touch:top-1 touch:size-8 touch:opacity-100"
        >
          <GripVertical className="size-3.5" />
        </button>
        {!titleField && (
          <button
            type="button"
            id={floating ? undefined : "edit-" + task.id}
            aria-label={t("Options for {{name}}", { name: task.title })}
            aria-haspopup="dialog"
            onClick={(event) => openMenu(event.currentTarget)}
            className="absolute end-1.5 top-1.5 grid size-6 cursor-pointer place-items-center rounded-full bg-card opacity-0 shadow-soft group-hover:opacity-100 hover:bg-muted focus-visible:opacity-100 focus-visible:outline-ring touch:end-1 touch:top-1 touch:size-8 touch:opacity-100"
          >
            <Pencil className="size-3" />
          </button>
        )}
      </article>
      {typeof unsaved === "object" && (
        <div role="alert" className="px-2 pt-1 text-xs text-destructive">
          <p>{unsaved.problem}</p>
          <div className="flex gap-1">
            <Button
              size="xs"
              variant="ghost"
              onClick={() => retryCard(task.id)}
            >
              {t("Try again")}
            </Button>
            <Button
              size="xs"
              variant="ghost"
              onClick={() => removeUnsaved(task.id)}
            >
              {t("Remove")}
            </Button>
          </div>
        </div>
      )}
      {confirmDialog}
      {menu && (
        <CardMenu
          task={task}
          at={menu}
          onClose={() => setMenu(null)}
          preview={(field) => (
            <TaskCard task={task} since={since} floating titleField={field} />
          )}
        />
      )}
    </div>
  )
})
