import dynamic from "next/dynamic"
import { useTheme } from "next-themes"
import { useCallback, useLayoutEffect } from "react"
import { useObjectUrl } from "@/hooks/use-object-url"
import { connected } from "../../api/client"
import { useBasics } from "../context"
import {
  requestBackground,
  useBackground,
  usePictureLooks,
  wavesText,
} from "./background"

// Loaded only where it shows, so a chosen picture does not pay for it.
const MovingWaves = dynamic(
  () => import("./moving-waves").then((m) => m.MovingWaves),
  { ssr: false }
)

/**
 * Behind every page of the app: the picture this person chose, or
 * slowly rolling waves, grey in light mode and navy in dark mode.
 */
export function Backdrop() {
  const dark = useTheme().resolvedTheme === "dark"
  const { workspace, viewer } = useBasics()
  const chosen = useBackground(viewer.id)
  const look = usePictureLooks(viewer.id)[dark ? "dark" : "light"]
  const picture = connected && chosen.kind === "picture" ? chosen.id : undefined
  const load = useCallback(
    () => requestBackground(workspace.id, picture ?? ""),
    [workspace.id, picture]
  )
  const { url, failed } = useObjectUrl(picture ? load : null)
  // Not while a picture is on its way: it would show for a moment.
  const waves = !picture || failed

  // The waves are too dark for the usual small grey text.
  const darkerText = waves && !dark
  useLayoutEffect(() => {
    if (!darkerText) return
    const { style } = document.documentElement
    style.setProperty("--muted-foreground", wavesText)
    return () => {
      style.removeProperty("--muted-foreground")
    }
  }, [darkerText])
  // The header blurs what scrolls under it instead of painting over this.
  const shows = url ? "picture" : waves ? "waves" : undefined
  useLayoutEffect(() => {
    if (!shows) return
    const { dataset } = document.documentElement
    dataset.backdrop = shows
    return () => {
      delete dataset.backdrop
    }
  }, [shows])
  // Only where it differs from the colour the mode has anyway.
  const text =
    url && look.text !== (dark ? "white" : "black") ? look.text : undefined
  useLayoutEffect(() => {
    if (!text) return
    const { dataset } = document.documentElement
    dataset.pageText = text
    return () => {
      delete dataset.pageText
    }
  }, [text])

  if (url)
    return (
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden transition-opacity duration-500 motion-reduce:transition-none starting:opacity-0"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- bytes from the API, already small */}
        <img
          src={url}
          alt=""
          decoding="async"
          className="size-full object-cover"
        />
        {/* Calms the picture, as this person set it in Settings. */}
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: `color-mix(in srgb, ${look.color} ${look.overlay}%, transparent)`,
            backdropFilter: `blur(${look.blur}px) saturate(1.5)`,
          }}
        />
      </div>
    )
  return waves ? <MovingWaves dark={dark} /> : null
}
