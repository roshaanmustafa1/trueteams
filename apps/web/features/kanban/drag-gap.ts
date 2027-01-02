import { gapOf } from "./use-flip"
import type { Move } from "../dashboard/data/task-fields"
import { spotAt, type Slot } from "./drag-spot"

/** The space between two cards of a list, `space-y-3`. */
const SPACING = 12

const listOf = (board: HTMLElement, stage: string) =>
  board.querySelector<HTMLElement>(
    `[data-stage="${CSS.escape(stage)}"] .column-scroll`
  )

/**
 * The cards of a list, without the one being dragged and those the server does
 * not know yet: nothing can be placed beside them.
 */
const cardsOf = (list: HTMLElement) => [
  ...list.querySelectorAll<HTMLElement>(
    "[data-card]:not([data-lifted], [data-unsaved])"
  ),
]

export const cardOf = (board: HTMLElement | null, id: string) =>
  board?.querySelector<HTMLElement>(`[data-card="${CSS.escape(id)}"]`)

/**
 * The room for a dragged card, made on the page itself. The board does not
 * render while a card is dragged, however many cards it has: only the final
 * move goes through React.
 */
export function openGap(board: HTMLElement, spot: Move, height: number) {
  closeGap(board)
  const list = listOf(board, spot.stage)
  if (!list) return
  const next = !spot.after && spot.anchor && cardOf(board, spot.anchor)
  if (next) {
    next.dataset.gap = ""
    next.style.paddingTop = height + SPACING + "px"
    return
  }
  // Below the last card. It has its spacing already when the dragged card is
  // still the last one in the page.
  const last = cardsOf(list).at(-1)
  const spaced = !last || last.nextElementSibling !== null
  list.dataset.gap = ""
  list.style.setProperty("--gap", height + (spaced ? 0 : SPACING) + "px")
}

export function closeGap(board: HTMLElement) {
  board.querySelectorAll<HTMLElement>("[data-gap]").forEach((el) => {
    delete el.dataset.gap
    el.style.paddingTop = ""
    el.style.removeProperty("--gap")
  })
}

/**
 * Takes the dragged card out of its list, but leaves it on the page, as wide as
 * it was.
 */
export function lift(card: HTMLElement) {
  if (card.dataset.lifted !== undefined) return
  card.style.width = card.offsetWidth + "px"
  card.dataset.lifted = ""
}
export const putDown = (board: HTMLElement) =>
  board.querySelectorAll<HTMLElement>("[data-lifted]").forEach((el) => {
    delete el.dataset.lifted
    el.style.width = ""
  })

/** Where the card came from. */
export function homeOf(card: HTMLElement, id: string, stage: string): Move {
  const list = card.closest<HTMLElement>(".column-scroll")
  const cards = list
    ? [...list.querySelectorAll<HTMLElement>("[data-card]")]
    : []
  const index = cards.indexOf(card)
  const next = cards[index + 1]?.dataset.card
  const anchor = next ?? cards[index - 1]?.dataset.card
  return {
    type: "move",
    id,
    stage,
    ...(anchor ? { anchor, after: !next } : {}),
  }
}

/** Where the card would land in a list, judged by the pointer's height. */
export function spotIn(
  board: HTMLElement,
  id: string,
  stage: string,
  y: number
): Move {
  const list = listOf(board, stage)
  const cards = list ? cardsOf(list) : []
  // Layout offsets, so cards still sliding aside do not move the target. They
  // leave out how far the list itself has been scrolled.
  const from =
    (cards[0]?.offsetParent?.getBoundingClientRect().top ?? 0) -
    (list?.scrollTop ?? 0)
  const slots: Slot[] = cards.map((card) => {
    const gap = gapOf(card)
    return {
      id: card.dataset.card!,
      top: from + card.offsetTop + gap,
      height: card.offsetHeight - gap,
    }
  })
  return spotAt(id, stage, slots, y)
}
