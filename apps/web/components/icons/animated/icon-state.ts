/** What the control around an icon is doing. */
export type IconState = "rest" | "active"

export type IconHub = {
  getState: () => IconState
  subscribe: (listener: (state: IconState) => void) => () => void
  emit: (state: IconState) => void
}

/** Tells an icon to move without rendering it, or anything around it, again. */
export function createIconHub(): IconHub {
  const listeners = new Set<(state: IconState) => void>()
  let current: IconState = "rest"
  return {
    getState: () => current,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    emit(state) {
      if (state === current) return
      current = state
      listeners.forEach((listener) => listener(state))
    },
  }
}
