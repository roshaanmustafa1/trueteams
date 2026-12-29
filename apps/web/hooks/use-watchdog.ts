import { useEffect } from "react"

/**
 * Ends a loading state that outlives every request deadline, so no screen can
 * wait for ever. `onStuck` must keep its identity between renders.
 */
export function useWatchdog(waiting: boolean, onStuck: () => void) {
  useEffect(() => {
    if (!waiting) return
    const timer = setTimeout(onStuck, 25_000)
    return () => clearTimeout(timer)
  }, [waiting, onStuck])
}
