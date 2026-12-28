/** One request at a time per subscription, with backoff during outages. */
export function pollVisible<T>(
  interval: number,
  load: () => Promise<T>,
  receive: (value: T) => void,
  failed?: () => void
) {
  let stopped = false
  let pending = false
  let delay = interval
  let timer: number | undefined

  function poll() {
    window.clearTimeout(timer)
    if (stopped || document.visibilityState !== "visible" || pending) return
    pending = true
    load()
      .then((value) => {
        delay = interval
        if (!stopped) receive(value)
      })
      .catch(() => {
        delay = Math.min(delay * 2, 60_000)
        if (!stopped) failed?.()
      })
      .finally(() => {
        pending = false
        if (!stopped && document.visibilityState === "visible")
          timer = window.setTimeout(poll, delay)
      })
  }

  document.addEventListener("visibilitychange", poll)
  poll()
  return () => {
    stopped = true
    window.clearTimeout(timer)
    document.removeEventListener("visibilitychange", poll)
  }
}
