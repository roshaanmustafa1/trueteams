import { widgets, type Widget } from "../model"
import { notificationKinds, type Preferences } from "../modules"

export type LocalPreferences = {
  hidden: Widget[]
  muted: Preferences["muted"]
}

/** Hidden widgets and muted notifications stay on this device. */
function localKey(workspace: string, viewer: string) {
  return "worklane:prefs:v1:" + workspace + ":" + viewer
}
export function readLocal(workspace: string, viewer: string): LocalPreferences {
  let saved: { hidden?: unknown; muted?: unknown } = {}
  try {
    saved = JSON.parse(
      localStorage.getItem(localKey(workspace, viewer)) ?? "{}"
    )
  } catch {
    // Damaged preferences fall back to the defaults.
  }
  const hidden = Array.isArray(saved.hidden) ? saved.hidden : []
  const muted = Array.isArray(saved.muted) ? saved.muted : []
  return {
    hidden: widgets.filter((w) => hidden.includes(w)),
    muted: notificationKinds.filter((k) => muted.includes(k)),
  }
}
export function writeLocal(
  workspace: string,
  viewer: string,
  preferences: LocalPreferences
) {
  localStorage.setItem(localKey(workspace, viewer), JSON.stringify(preferences))
}
