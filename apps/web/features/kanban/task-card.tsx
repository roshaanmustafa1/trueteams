import { useState, type ReactNode } from "react"
import { useDraggable } from "@dnd-kit/core"
import {
  AlignLeft,
  ArrowRight,
  Flag,
  GripVertical,
  ListChecks,
  MessageSquare,
  Paperclip,
  Pencil,
  Trash2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useToast } from "@/components/ui/toast"
import { useWorkspace, type TaskSection } from "../dashboard/context"
import {
  assigneesOf,
  deadlineOf,
  dueLabel,
  localDay,
  stagesOf,
  type Task,
} from "../dashboard/model"
import { MemberButton } from "../dashboard/member-button"
import { canManage } from "../dashboard/modules"
import { Avatar } from "@/components/ui/avatar"
import { confirmDeleteTask } from "../tasks/confirm-delete"
import { CardTimer } from "../views/timer"
import { CardMenu } from "./card-menu"
import { useTranslation } from "react-i18next"

const priorityTone = {
  High: "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300",
  Medium:
    "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  Low: "bg-zinc-200 text-zinc-700 dark:bg-slate-500/20 dark:text-slate-300",
}
type CardProps = {
  task: Task
  manual?: boolean
  before?: Task | undefined
  after?: Task | undefined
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
  const style = cn("-mx-1 flex h-6 items-center gap-1 px-1", className)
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

export function TaskCard({
  task,
  manual,
  before,
  after,
  floating = false,
  titleField,
}: CardProps) {
  const { t } = useTranslation()
  const { data, open, save } = useWorkspace()
  const assigned = assigneesOf(task)
  const people = data.members.filter((m) => assigned.includes(m.id))
  const {
    setNodeRef: setDragRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    isDragging,
  } = useDraggable({
    id: floating ? task.id + ":floating" : task.id,
    disabled: floating,
  })
  const toast = useToast()
  // Set while the card's menu is open, to where the card was.
  const [menu, setMenu] = useState<DOMRect | null>(null)
  function openMenu(element: Element) {
    const card = element.closest("article")
    if (card) setMenu(card.getBoundingClientRect())
  }
  const checked = task.subtasks.filter((s) => s.done).length
  const comments = t("commentCount", { count: task.comments.length })
  // The copies shown while dragging or under the menu only look like the card.
  const opens = (section: TaskSection) =>
    floating ? undefined : () => open({ id: task.id, section })
  const deadline = deadlineOf(task)
  const running = data.timer?.task === task.id
  const stages = stagesOf(data.projects.find((p) => p.id === task.project))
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
      toast.add({ title, description: task.title })
      const status = document.getElementById("board-status")
      if (status) status.textContent = title + ": " + task.title
      requestAnimationFrame(() =>
        document.getElementById("handle-" + task.id)?.focus()
      )
    }
  }
  return (
    <div data-card={floating ? undefined : task.id} className="rounded-xl">
      <article
        ref={setDragRef}
        {...listeners}
        // Right click, or the menu key while the card has focus.
        onContextMenu={(event) => {
          if (floating) return
          event.preventDefault()
          openMenu(event.currentTarget)
        }}
        className={cn(
          "group relative cursor-grab rounded-xl border bg-card text-card-foreground shadow-xs transition-[border-color,box-shadow] duration-200 select-none hover:border-primary/40 hover:shadow-raised",
          task.done && "border-success/50",
          deadline && "deadline-" + deadline,
          isDragging && "opacity-0",
          floating &&
            (titleField ? "shadow-raised" : "cursor-grabbing shadow-raised"),
          data.timer?.task === task.id
            ? "border-primary ring-2 ring-primary/40"
            : "hover:ring-1 hover:ring-primary/40"
        )}
      >
        <div className="space-y-1.5 p-2.5">
          <div className="flex flex-wrap items-center gap-1.5 pe-6 text-[10px]">
            {task.done && (
              <span className="rounded-full bg-success px-2 py-0.5 font-semibold text-card">
                {t("Done")}
              </span>
            )}
            <span
              className={cn(
                "flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold",
                priorityTone[task.priority]
              )}
            >
              <Flag className="size-3" aria-hidden />
              <span aria-hidden>
                {t(task.priority === "Medium" ? "Med" : task.priority)}
              </span>
              <span className="sr-only">
                {t(task.priority)} {t("priority")}
              </span>
            </span>
            {/* The arrow says which is which; the words are in the tooltip and
                for screen readers. */}
            <span
              className="flex items-center gap-1 rounded-full border px-2 py-0.5 whitespace-nowrap"
              title={
                t("Start") +
                " " +
                dueLabel(task.start) +
                " · " +
                t("Due") +
                " " +
                dueLabel(task.due)
              }
            >
              <span className="text-muted-foreground">
                <span className="sr-only">{t("Start")} </span>
                <time
                  dateTime={task.start}
                  className="font-medium text-foreground"
                >
                  {dueLabel(task.start)}
                </time>
              </span>
              <ArrowRight
                className="size-3 text-muted-foreground rtl:rotate-180"
                aria-hidden
              />
              <span
                className={cn(
                  "text-muted-foreground",
                  !task.done && task.due < localDay() && "text-destructive",
                  !task.done && task.due === localDay() && "text-warning"
                )}
              >
                <span className="sr-only">{t("Due")} </span>
                <time
                  dateTime={task.due}
                  className={cn(
                    "font-semibold",
                    (task.done || task.due > localDay()) && "text-foreground"
                  )}
                >
                  {dueLabel(task.due)}
                </time>
              </span>
            </span>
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
          <div className="flex min-h-6 items-center gap-2.5 text-[10px] text-muted-foreground">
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
                    !running &&
                      "opacity-0 group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100"
                  )}
                >
                  <CardTimer taskId={task.id} title={task.title} />
                </span>
              )}
              <span className="flex -space-x-1.5">
                {people.map((person) => (
                  <span
                    key={person.id}
                    className="flex rounded-full ring-2 ring-card"
                  >
                    {floating ? (
                      <Avatar
                        member={person}
                        className="size-5.5 text-[0.5625rem]"
                      />
                    ) : (
                      <MemberButton
                        member={person}
                        className="size-5.5 text-[0.5625rem]"
                      />
                    )}
                  </span>
                ))}
              </span>
              {!titleField && !floating && canManage(data.viewer.role) && (
                <button
                  type="button"
                  aria-label={t("Delete {{name}}", { name: task.title })}
                  title={t("Delete task")}
                  // A press here must not start dragging the card.
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => {
                    if (confirmDeleteTask(task.title))
                      void save({ type: "delete-task", id: task.id })
                  }}
                  // Takes no room until wanted, so the faces sit in the corner and
                  // slide over when it appears.
                  className="-ms-1 grid h-6 w-0 cursor-pointer place-items-center overflow-hidden rounded-full text-destructive opacity-0 group-hover:ms-0 group-hover:w-6 group-hover:opacity-100 hover:bg-destructive/10 focus-visible:ms-0 focus-visible:w-6 focus-visible:opacity-100 focus-visible:outline-ring motion-safe:transition-[width,margin,opacity] motion-safe:duration-200 [@media(hover:none)]:ms-0 [@media(hover:none)]:w-6 [@media(hover:none)]:opacity-100"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </span>
          </div>
        </div>
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          id={floating ? undefined : "handle-" + task.id}
          onKeyDown={moveWithKeyboard}
          aria-label={t("Move {{name}}", { name: task.title })}
          // Hidden with a mouse, which drags the card itself. Keyboard and
          // touch users still need it to move a card.
          className="pointer-events-none absolute end-8 top-1.5 grid size-6 cursor-grab touch-none place-items-center rounded-md bg-card text-muted-foreground opacity-0 focus-visible:opacity-100 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100"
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
            className="absolute end-1.5 top-1.5 grid size-6 cursor-pointer place-items-center rounded-full border bg-card opacity-0 shadow-sm group-hover:opacity-100 hover:bg-muted focus-visible:opacity-100 focus-visible:outline-ring [@media(hover:none)]:opacity-100"
          >
            <Pencil className="size-3" />
          </button>
        )}
      </article>
      {menu && (
        <CardMenu
          task={task}
          at={menu}
          onClose={() => setMenu(null)}
          preview={(field) => (
            <TaskCard task={task} floating titleField={field} />
          )}
        />
      )}
    </div>
  )
}
