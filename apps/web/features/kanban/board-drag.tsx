import { autoScrollForElements } from "@atlaskit/pragmatic-drag-and-drop-auto-scroll/element"
import { combine } from "@atlaskit/pragmatic-drag-and-drop/utils/combine"
import {
  dropTargetForElements,
  monitorForElements,
  type ElementDragPayload,
} from "@atlaskit/pragmatic-drag-and-drop/element/adapter"
import type { DragLocation } from "@atlaskit/pragmatic-drag-and-drop/types"
import { preventUnhandled } from "@atlaskit/pragmatic-drag-and-drop/utils/prevent-unhandled"
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react"
import { createPortal, flushSync } from "react-dom"
import { useTranslation } from "react-i18next"
import { DoneSpark, type ClickSparkHandle } from "@/components/ui/done-spark"
import { useStable } from "@/hooks/use-stable"
import { useWorkspace } from "../dashboard/context"
import type { Move } from "../dashboard/data/task-fields"
import type { Task } from "../dashboard/model"
import {
  cardOf,
  closeGap,
  homeOf,
  lift,
  openGap,
  putDown,
  spotIn,
} from "./drag-gap"
import { cardHelp, changesOrder } from "./drag-spot"
import { followPointer } from "./follow-pointer"
import { TaskCard } from "./task-card"
import { GLIDE, useFlip } from "./use-flip"

const isCard = ({ source }: { source: ElementDragPayload }) =>
  typeof source.data.card === "string"

/**
 * Keeps every list's scrollbar as it is, shown or not, until the returned
 * function runs. One that appears as a card comes in makes the others narrower.
 */
function holdScrollbars(board: HTMLElement) {
  const lists = [...board.querySelectorAll<HTMLElement>(".column-scroll")]
  // All read before any is changed, so the board is laid out only once.
  const scrolls = lists.map((list) => list.scrollHeight > list.clientHeight)
  lists.forEach((list, index) => {
    if (scrolls[index]) list.style.overflowY = "scroll"
    else list.style.scrollbarWidth = "none"
  })
  return () =>
    lists.forEach((list) => {
      list.style.overflowY = ""
      list.style.scrollbarWidth = ""
    })
}

/**
 * Glides the dropped card from where it was released into its slot. A copy
 * does it above the board, because a list cuts off what reaches past its edge.
 */
function settle(card: HTMLElement, copy: HTMLElement, from: DOMRect) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
  copy.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"))
  copy.inert = true
  copy.ariaHidden = "true"
  // A slide still running would skew the measurement.
  card.getAnimations().forEach((animation) => animation.cancel())
  const to = card.getBoundingClientRect()
  /** Puts the copy where the glide starts, moved along with the slot. */
  const place = (slot: DOMRect) =>
    Object.assign(copy.style, {
      left: from.left + slot.left - to.left + "px",
      top: from.top + slot.top - to.top + "px",
    })
  place(to)
  Object.assign(copy.style, { transform: "", zIndex: "30" })
  document.body.append(copy)
  card.style.visibility = "hidden"
  const glide = copy.animate(
    [
      // Lists with a scrollbar have narrower cards.
      { transform: "none", width: from.width + "px" },
      {
        transform: `translate(${to.left - from.left}px, ${to.top - from.top}px)`,
        width: to.width + "px",
      },
    ],
    { duration: 220, easing: GLIDE, fill: "forwards" }
  )
  // The list may scroll, or make room for the next card, before this one is in.
  let slot = to
  let frame = requestAnimationFrame(function follow() {
    if (!card.isConnected) return glide.finish()
    const now = card.getBoundingClientRect()
    if (now.left !== slot.left || now.top !== slot.top) place(now)
    slot = now
    frame = requestAnimationFrame(follow)
  })
  const land = () => {
    cancelAnimationFrame(frame)
    copy.remove()
    card.style.visibility = ""
  }
  glide.finished.then(land, land)
}

type Dragged = { task: Task; box: DOMRect }

export function BoardDrag({
  children,
  board,
}: {
  board: RefObject<HTMLDivElement | null>
  children: ReactNode
}) {
  const { t } = useTranslation()
  const { data, save } = useWorkspace()
  const [dragged, setDragged] = useState<Dragged>()
  const layer = useRef<HTMLDivElement>(null)
  const pointer = useRef<ReturnType<typeof followPointer>>(undefined)
  /** Where dropping now would put the card. Kept out of React on purpose. */
  const spot = useRef<Move>(undefined)
  const height = useRef(0)
  const spark = useRef<ClickSparkHandle>(null)
  const freeScrollbars = useRef<() => void>(undefined)
  const landing = useRef<ReturnType<typeof setTimeout>>(undefined)
  const slide = useFlip(board)

  const start = useStable((source: ElementDragPayload) => {
    const task = data.tasks.find((t) => t.id === source.data.card)
    const card = task && cardOf(board.current, task.id)
    if (!board.current || !card) return
    clearTimeout(landing.current)
    freeScrollbars.current?.()
    freeScrollbars.current = holdScrollbars(board.current)
    // Makes a drop anywhere count as handled, so no browser flies it back.
    preventUnhandled.start()
    const box = card.getBoundingClientRect()
    height.current = box.height
    const home = homeOf(card, task.id, task.stage)
    spot.current = home
    // At once, or the card would be gone for a frame before its copy shows.
    flushSync(() => setDragged({ task, box }))
    pointer.current?.place()
    lift(card)
    openGap(board.current, home, box.height)
  })

  /** Opens the gap somewhere else, or closes it when there is no spot. */
  const show = useStable((next: Move | undefined, id: string) => {
    if (!board.current) return
    const card = cardOf(board.current, id)
    // A refresh meanwhile may have built the card or the gap again.
    const intact =
      card?.dataset.lifted !== undefined &&
      board.current.querySelector("[data-gap]")
    const now = spot.current
    if (
      intact &&
      next?.stage === now?.stage &&
      next?.anchor === now?.anchor &&
      next?.after === now?.after
    )
      return
    if (card) lift(card)
    spot.current = next
    if (next) openGap(board.current, next, height.current)
    else closeGap(board.current)
    slide()
  })

  /** The spot under the pointer; undefined off the board. */
  const spotUnder = useStable((location: DragLocation, id: string) => {
    const targets = location.dropTargets
    if (!board.current || !targets.some(({ data }) => data.board)) return
    const stage = targets.find(({ data }) => data.stage)?.data.stage
    // Between two lists the card stays where the board shows it.
    return typeof stage === "string"
      ? spotIn(board.current, id, stage, location.input.clientY)
      : spot.current
  })

  const drag = useStable((source: ElementDragPayload, now: DragLocation) => {
    const id = String(source.data.card)
    const next = spotUnder(now, id)
    const task = data.tasks.find((t) => t.id === id)
    const card = cardOf(board.current, id)
    // Off the board, the gap goes back to where the card came from.
    show(next ?? (task && card ? homeOf(card, id, task.stage) : next), id)
  })

  const drop = useStable((source: ElementDragPayload, now: DragLocation) => {
    preventUnhandled.stop()
    const id = String(source.data.card)
    const move = spotUnder(now, id)
    const from = layer.current?.getBoundingClientRect()
    const copy = layer.current?.cloneNode(true) as HTMLElement | undefined
    const previous = data.tasks.find((t) => t.id === id)
    spot.current = undefined
    if (board.current) {
      closeGap(board.current)
      putDown(board.current)
    }
    // At once, so the card takes the place of the gap within the same frame.
    flushSync(() => {
      setDragged(undefined)
      if (move && previous && changesOrder(data.tasks, move)) void save(move)
    })
    const card = cardOf(board.current, id)
    if (card && copy && from) settle(card, copy, from)
    if (from && move?.stage === "Done" && previous && !previous.done)
      spark.current?.spark(from.x + from.width / 2, from.y + from.height / 2)
    // Once the card has landed and the others have made room.
    landing.current = setTimeout(() => freeScrollbars.current?.(), 300)
  })

  useEffect(() => {
    const element = board.current
    if (!element) return
    const following = followPointer(() => layer.current)
    pointer.current = following
    return combine(
      following.stop,
      monitorForElements({
        canMonitor: isCard,
        onDragStart: ({ source }) => start(source),
        onDrag: ({ source, location }) => drag(source, location.current),
        // Also when the pointer leaves the window, which is not a move.
        onDropTargetChange: ({ source, location }) =>
          drag(source, location.current),
        onDrop: ({ source, location }) => drop(source, location.current),
      }),
      // The board itself is a target too: over it, but between two lists, a
      // drop still counts. Only Escape and drops elsewhere have no target.
      dropTargetForElements({
        element,
        canDrop: isCard,
        getData: () => ({ board: true }),
      }),
      autoScrollForElements({
        element,
        canScroll: isCard,
        getAllowedAxis: () => "horizontal",
      }),
      () => {
        clearTimeout(landing.current)
        preventUnhandled.stop()
      }
    )
  }, [board, start, drag, drop])

  return (
    <>
      {children}
      <p id={cardHelp} hidden>
        {t(
          "Use the left and right arrow keys to change status. In manual order, use up and down to reorder."
        )}
      </p>
      {/* Covers the screen without catching the pointer, only to draw on. */}
      {createPortal(
        <div className="pointer-events-none fixed inset-0 z-50">
          <DoneSpark ref={spark} />
        </div>,
        document.body
      )}
      {/* The card under the pointer. The browser's own picture of it would be
          half transparent, and more so on Windows for one this wide. */}
      {dragged &&
        createPortal(
          <div
            ref={layer}
            inert
            className="pointer-events-none fixed z-999"
            style={{
              left: dragged.box.left,
              top: dragged.box.top,
              width: dragged.box.width,
            }}
          >
            <TaskCard
              task={dragged.task}
              since={
                data.timer?.task === dragged.task.id
                  ? data.timer.started
                  : undefined
              }
              floating
            />
          </div>,
          document.body
        )}
    </>
  )
}
