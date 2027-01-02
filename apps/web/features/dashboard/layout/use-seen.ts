import { useEffect, useState } from "react"
import type { View } from "../context"
import type { Dashboard } from "../model"
import { allSeen, withSeen, type Seen } from "./counts"

function load(key: string): Seen | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "") as Seen
    if (
      [saved.documents, saved.projects, saved.members].every(Array.isArray) &&
      typeof saved.activity === "number"
    )
      return saved
  } catch {
    // Nothing saved yet, or not readable.
  }
  return undefined
}

/** What the viewer has seen in this workspace. It stays in this browser. */
export function useSeen(data: Dashboard, view: View) {
  const key = "trueteams:seen:" + data.workspace.id + ":" + data.viewer.id
  const [saved, setSaved] = useState(() => load(key) ?? allSeen(data))
  const seen = withSeen(saved, data, view)
  if (seen !== saved) setSaved(seen)
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(seen))
    } catch {
      // Storage is full or blocked: the counts last until a reload.
    }
  }, [key, seen])
  return seen
}
