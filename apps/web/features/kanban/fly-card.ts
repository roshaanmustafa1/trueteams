const FLIGHT = 650
/** How long to wait for the board to show the card in its new list. */
const PATIENCE = 1500

/**
 * Shows a card travelling to the list it is about to be moved to. Call it just
 * before the move. A copy flies above the board, because a list hides whatever
 * leaves its edges. Does nothing where the card is not on screen.
 */
export function flyCard(id: string, delay = 0) {
  const find = () =>
    document.querySelector<HTMLElement>(`[data-card="${CSS.escape(id)}"]`)
  const listOf = (card: HTMLElement) =>
    card.closest<HTMLElement>("[data-stage]")?.dataset.stage
  const source = find()
  if (!source) return
  const list = listOf(source)
  const from = source.getBoundingClientRect()
  const copy = source.cloneNode(true) as HTMLElement
  copy.removeAttribute("data-card")
  copy.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"))
  copy.inert = true
  copy.ariaHidden = "true"
  Object.assign(copy.style, {
    position: "fixed",
    left: from.left + "px",
    top: from.top + "px",
    width: from.width + "px",
    margin: "0",
    pointerEvents: "none",
    // Under a dialog that is still fading out.
    zIndex: "30",
  })

  const started = performance.now()
  function arrive() {
    const card = find()
    if (!card || listOf(card) === list) {
      // A filter may hide the card in its new list.
      if (performance.now() - started < PATIENCE) requestAnimationFrame(arrive)
      return
    }
    // The board's own slide would skew the measurement.
    card.getAnimations().forEach((animation) => animation.cancel())
    card.scrollIntoView({ block: "nearest", inline: "nearest" })
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const to = card.getBoundingClientRect()
    document.body.append(copy)
    card.style.visibility = "hidden"
    const flight = copy.animate(
      [
        { transform: "none" },
        {
          transform: `translate(${to.left - from.left}px, ${to.top - from.top}px)`,
        },
      ],
      {
        delay,
        duration: FLIGHT,
        easing: "cubic-bezier(0.4, 0, 0.2, 1)",
        fill: "both",
      }
    )
    const land = () => {
      copy.remove()
      card.style.visibility = ""
      card.animate(
        [
          { boxShadow: "0 0 0 3px var(--success)" },
          { boxShadow: "0 0 0 3px transparent" },
        ],
        { duration: 900, easing: "ease-out" }
      )
    }
    flight.finished.then(land, land)
  }
  requestAnimationFrame(arrive)
}
