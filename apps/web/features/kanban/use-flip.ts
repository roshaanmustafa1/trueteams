import { useEffect, useLayoutEffect, useRef, type RefObject } from "react"
import { useStable } from "@/hooks/use-stable"

/** The id of the space a list's new-card form takes above its cards. */
export const formSpace = (stage: string) => "new-card-space-" + stage

/**
 * Quick at once, then slowing down. One that starts slowly would make a card
 * hesitate each time the gap moves on before its slide is over.
 */
export const GLIDE = "cubic-bezier(0.2, 0.8, 0.2, 1)"

type Place = { left: number; top: number; form: number }

/** Every card in its list; one being dragged is in none. */
const cardsOn = (board: HTMLElement | null) =>
  board?.querySelectorAll<HTMLElement>("[data-card]:not([data-lifted])") ?? []

/** The room held open above a card for the one being dragged. */
export const gapOf = (card: HTMLElement) =>
  parseFloat(card.style.paddingTop) || 0

/** Offsets ignore running transforms and the board's scroll position. */
function placeOf(card: HTMLElement): Place {
  const stage = card.closest<HTMLElement>("[data-stage]")?.dataset.stage
  const form = document.getElementById(formSpace(stage ?? ""))
  return {
    left: card.offsetLeft,
    top: card.offsetTop + gapOf(card),
    form: form?.offsetHeight ?? 0,
  }
}

type Size = { cards: number; height: number; form: number }

const listsOn = (board: HTMLElement | null) =>
  board?.querySelectorAll<HTMLElement>("[data-list]") ?? []

const stageOf = (el: HTMLElement) =>
  el.closest<HTMLElement>("[data-stage]")?.dataset.stage ?? ""

function sizeOf(list: HTMLElement): Size {
  return {
    // An open gap takes the place of a card.
    cards:
      list.querySelectorAll(
        "[data-card]:not([data-lifted]), [data-gap]:not([data-card])"
      ).length + list.querySelectorAll("[data-card][data-gap]").length,
    height: list.offsetHeight,
    form: document.getElementById(formSpace(stageOf(list)))?.offsetHeight ?? 0,
  }
}

const scrollerOf = (list: HTMLElement) =>
  list.querySelector<HTMLElement>(".column-scroll")

const overflows = (el: HTMLElement | null) =>
  Boolean(el && el.scrollHeight > el.clientHeight)

/** Marks the lists that have more cards than fit on the board. */
function markFull(lists: HTMLElement[]) {
  const scrollers = lists.map(scrollerOf)
  // Without the space a full list has below its cards.
  scrollers.forEach((el) => el?.removeAttribute("data-full"))
  const full = scrollers.map(overflows)
  scrollers.forEach((el, index) =>
    el?.toggleAttribute("data-full", full[index])
  )
}

/**
 * Slides `[data-card]` elements to their new place, and lists to their new
 * height, when the board changes. Returns the same for a change made to the
 * page without rendering.
 */
export function useFlip(board: RefObject<HTMLElement | null>) {
  const positions = useRef(new Map<string, Place>())
  const sizes = useRef(new Map<string, Size>())
  // The window may have moved the cards since the board last rendered. Without
  // this they would all slide over from their old places on the next change.
  useEffect(() => {
    const remember = () => {
      cardsOn(board.current).forEach((el) =>
        positions.current.set(el.dataset.card!, placeOf(el))
      )
      const still = [...listsOn(board.current)].filter(
        (list) => !list.getAnimations().length
      )
      markFull(still)
      still.forEach((list) => sizes.current.set(stageOf(list), sizeOf(list)))
    }
    window.addEventListener("resize", remember)
    window.addEventListener("pointerdown", remember, true)
    return () => {
      window.removeEventListener("resize", remember)
      window.removeEventListener("pointerdown", remember, true)
    }
  }, [board])
  const slide = useStable(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
    const next = new Map<string, Place>()
    // Measured first and moved after: mixing the two makes the browser lay the
    // whole board out again for every card.
    const slides: { el: HTMLElement; x: number; y: number }[] = []
    let crossed = false
    // The part of each list that shows, in the same measure as its cards.
    const views = new Map<Element, { from: number; to: number }>()
    const viewOf = (list: HTMLElement) => {
      const known = views.get(list)
      if (known) return known
      const from = list.offsetTop + list.scrollTop
      const view = { from, to: from + list.clientHeight }
      views.set(list, view)
      return view
    }
    cardsOn(board.current).forEach((el) => {
      const id = el.dataset.card!
      const at = placeOf(el)
      next.set(id, at)
      const old = positions.current.get(id)
      if (!old || reduced) return
      // The form moves the cards below it by itself as it opens and closes;
      // sliding them as well would make them jump. A pixel is only rounding.
      const same = old.left === at.left
      if (!same) crossed = true
      const moved = old.top - at.top - (same ? old.form - at.form : 0)
      if (same && Math.abs(moved) <= 1) return
      // One scrolled out of its list, before and after, has nothing to show.
      const list = same && el.closest<HTMLElement>(".column-scroll")
      if (list) {
        const { from, to } = viewOf(list)
        const [high, low] = [
          Math.min(old.top, at.top),
          Math.max(old.top, at.top) + el.offsetHeight,
        ]
        if (low < from || high > to) return
      }
      // A slide still running carries on from where the card is now.
      const { m41, m42 } = new DOMMatrix(getComputedStyle(el).transform)
      slides.push({ el, x: old.left - at.left + m41, y: moved + m42 })
    })
    // Lists that gained or lost cards. Others keep the height they have.
    const changed: { list: HTMLElement; from: number | undefined }[] = []
    listsOn(board.current).forEach((list) => {
      const stage = stageOf(list)
      const old = sizes.current.get(stage)
      const now = sizeOf(list)
      const running = list.getAnimations()
      if (old?.cards === now.cards) {
        if (!running.length) sizes.current.set(stage, now)
        return
      }
      // The form opens and closes by itself.
      const before = old && old.height - old.form + now.form
      changed.push({ list, from: running.length ? now.height : before })
    })
    changed.forEach(({ list }) =>
      list.getAnimations().forEach((animation) => animation.cancel())
    )
    markFull(changed.map(({ list }) => list))
    const resizes = changed.map(({ list, from }) => {
      const now = sizeOf(list)
      sizes.current.set(stageOf(list), now)
      return { list, from, to: now.height, bar: overflows(scrollerOf(list)) }
    })
    const started = slides.map(({ el, x, y }) => {
      el.getAnimations().forEach((animation) => animation.cancel())
      return el.animate(
        [{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }],
        { duration: 250, easing: GLIDE }
      )
    })
    for (const { list, from, to, bar } of resizes) {
      if (reduced || from === undefined || Math.abs(from - to) <= 1) continue
      const hidden = bar ? {} : { "--list-bar": "none" }
      started.push(
        list.animate(
          [
            { height: from + "px", ...hidden },
            { height: to + "px", ...hidden },
          ],
          { duration: 250, easing: GLIDE }
        )
      )
    }
    // A card new to a list is built again there, which holds up a frame or
    // two. The slides wait for that, or their first half would be skipped.
    if (crossed) {
      started.forEach((animation) => animation.pause())
      requestAnimationFrame(() =>
        requestAnimationFrame(() =>
          started.forEach((animation) => {
            // One that was cancelled meanwhile must not start again.
            if (animation.playState === "paused") animation.play()
          })
        )
      )
    }
    positions.current = next
  })
  useLayoutEffect(slide)
  return slide
}
