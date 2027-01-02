import { useSyncExternalStore } from "react"

// One timer for everyone who watches, however many cards are shown.
const watchers = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | undefined

function watch(check: () => void) {
  watchers.add(check)
  timer ??= setInterval(() => watchers.forEach((each) => each()), 15_000)
  return () => {
    watchers.delete(check)
    if (watchers.size) return
    clearInterval(timer)
    timer = undefined
  }
}

/**
 * A text that depends on the time, kept right to within a quarter of a minute.
 * Renders again only when the text itself changes.
 */
export function useTimed(text: () => string) {
  return useSyncExternalStore(watch, text, () => "")
}
