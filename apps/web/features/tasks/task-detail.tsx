"use client"

import { Share2Icon } from "@/components/icons/hover-icons"
import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import { shareOnWhatsApp } from "./share"
import { useWorkspace, type TaskSection } from "../dashboard/context"
import { TaskProperties } from "./task-properties"
import { TaskEditForm } from "./task-edit-form"
import { TaskDescription } from "./task-description"
import { TaskChecklist } from "./task-checklist"
import { TaskDiscussion } from "./task-discussion"
import { TaskFiles } from "./task-files"
import { TaskActivity } from "./task-activity"
import { TaskDelete } from "./task-delete"
import { TaskTimer } from "../views/timer"
import { useTranslation } from "react-i18next"

/** Blinks a soft tint behind a part twice, to show where it is. */
function highlight(part: Element) {
  const tint = "color-mix(in srgb, var(--primary) 18%, transparent)"
  const off = {
    borderRadius: "0.5rem",
    backgroundColor: "transparent",
    boxShadow: "0 0 0 8px transparent",
  }
  // The shadow carries the tint a little past the text.
  const on = {
    ...off,
    backgroundColor: tint,
    boxShadow: "0 0 0 8px " + tint,
  }
  // One steady tint for people who asked for less motion.
  if (matchMedia("(prefers-reduced-motion: reduce)").matches)
    return part.animate([on, on], { duration: 2000 })
  return part.animate([off, on, off], {
    duration: 700,
    iterations: 2,
    easing: "ease-in-out",
  })
}

export function TaskDetail({
  taskId,
  editing = false,
  section,
  onDirty,
}: {
  taskId: string
  editing?: boolean
  /** Called when something typed into the edit form is not saved yet. */
  onDirty: () => void
  /** The part to bring into view, such as the comments. */
  section?: TaskSection | undefined
}) {
  const { t } = useTranslation()
  const { data } = useWorkspace()
  const task = data.tasks.find((entry) => entry.id === taskId)
  useEffect(() => {
    if (!section) return
    let mark: Animation | undefined
    // Runs after the opening dialog has placed its own focus.
    const timer = setTimeout(() => {
      const heading = document.getElementById(section + "-heading")
      if (!heading) return
      heading.tabIndex = -1
      // The highlight shows the place; a second outline would only repeat it.
      heading.style.outline = "none"
      heading.focus({ preventScroll: true })
      const part = heading.closest("section") ?? heading
      // Keeps the tint clear of the popup's edge.
      part.style.scrollMargin = heading.style.scrollMargin = "1rem"
      part.scrollIntoView({ block: "nearest" })
      // A part taller than the popup should show its beginning.
      heading.scrollIntoView({ block: "nearest" })
      mark = highlight(part)
    }, 100)
    return () => {
      clearTimeout(timer)
      mark?.cancel()
    }
  }, [taskId, section])
  if (!task)
    return <p role="status">{t("This task is no longer available.")}</p>
  if (editing) return <TaskEditForm task={task} onDirty={onDirty} />
  return (
    // The task on the left, its properties first; the talk beside it.
    <div className="grid min-w-0 gap-5 md:grid-cols-5">
      <div className="min-w-0 space-y-4 md:col-span-3">
        <TaskProperties task={task} />
        <TaskDescription task={task} />
        <div className="border-t pt-4">
          <TaskChecklist task={task} readOnly />
        </div>
        <div className="border-t pt-4">
          <TaskFiles task={task} readOnly />
        </div>
        <div className="flex flex-wrap items-center gap-3 border-t pt-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => shareOnWhatsApp(data.workspace.id, task)}
          >
            <Share2Icon />
            {t("Share on WhatsApp")}
          </Button>
          <TaskTimer taskId={task.id} />
          <TaskDelete task={task} />
        </div>
        <TaskActivity taskId={task.id} />
      </div>
      <aside className="min-w-0 md:col-span-2 md:flex md:flex-col md:border-s md:ps-5">
        <TaskDiscussion task={task} />
      </aside>
    </div>
  )
}
