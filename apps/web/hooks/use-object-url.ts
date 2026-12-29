import { useEffect, useState } from "react"

type Load = () => Promise<Blob>
type Result = { load: Load; url?: string; failed?: boolean }

/**
 * An address for bytes fetched from the API, released when no longer shown.
 * `load` must keep its identity between renders; null fetches nothing.
 */
export function useObjectUrl(load: Load | null) {
  const [result, setResult] = useState<Result>()
  useEffect(() => {
    if (!load) return
    let active = true
    let made: string | undefined
    load()
      .then((blob) => {
        if (!active) return
        made = URL.createObjectURL(blob)
        setResult({ load, url: made })
      })
      .catch(() => {
        if (active) setResult({ load, failed: true })
      })
    return () => {
      active = false
      if (made) URL.revokeObjectURL(made)
      // The same request can come back later; its old answer must not.
      setResult(undefined)
    }
  }, [load])
  // An answer counts only for the request that asked for it, so the render
  // that switches requests shows neither the old file nor the old error.
  const current = result?.load === load ? result : undefined
  return { url: current?.url, failed: current?.failed ?? false }
}
