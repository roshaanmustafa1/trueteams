import { useCallback, useLayoutEffect, useRef } from "react"

/**
 * A function that never changes identity but always runs the latest version,
 * so whoever receives it does not render again. For events, not for render.
 */
export function useStable<Args extends unknown[], Result>(
  callback: (...args: Args) => Result
) {
  const latest = useRef(callback)
  useLayoutEffect(() => {
    latest.current = callback
  })
  return useCallback((...args: Args) => latest.current(...args), [])
}
