/** The part of the overlay that is moved. */
type Layer = { style: { transform: string } }

/**
 * Keeps the dragged card's copy under the pointer, at the point where the card
 * was picked up. It moves in the browser's own drag events: the drag library
 * reports a move a frame later, and not at all when the drop comes first, so a
 * quick drop used to start from where the pointer had been.
 */
export function followPointer(
  layer: () => Layer | null,
  page: EventTarget = window
) {
  const from = { x: 0, y: 0 }
  const now = { x: 0, y: 0 }
  function place() {
    const copy = layer()
    if (copy)
      copy.style.transform = `translate(${now.x - from.x}px, ${now.y - from.y}px)`
  }
  function move(event: Event) {
    const { clientX: x, clientY: y } = event as DragEvent
    Object.assign(now, { x, y })
    if (event.type === "dragstart") Object.assign(from, now)
    place()
  }
  // Not "dragend": after Escape its position is not where the card was seen.
  const events = ["dragstart", "dragover", "drop"]
  events.forEach((name) => page.addEventListener(name, move, true))
  return {
    /** For a copy that appears after the pointer has already moved. */
    place,
    stop: () =>
      events.forEach((name) => page.removeEventListener(name, move, true)),
  }
}
