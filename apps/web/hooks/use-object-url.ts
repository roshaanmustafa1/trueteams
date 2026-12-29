import { useEffect, useState } from "react"

/**
 * An address for bytes fetched from the API, released when no longer shown.
 * `load` must keep its identity between renders; null fetches nothing.
 */
export function useObjectUrl(load: (() => Promise<Blob>) | null) {
  const [url, setUrl] = useState<string>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!load) return
    let active = true
    let made: string | undefined
    load()
      .then((blob) => {
        if (!active) return
        made = URL.createObjectURL(blob)
        setUrl(made)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
      if (made) URL.revokeObjectURL(made)
    }
  }, [load])
  return { url, failed }
}
