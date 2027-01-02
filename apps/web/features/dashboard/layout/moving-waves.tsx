import { monitorForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter"
import { useEffect, useState, useSyncExternalStore } from "react"
import GradientWaves from "@/components/react-bits/gradient-waves"
import { waves } from "./background"

/** Phones and reduced motion get the same picture, held still. */
const moves =
  "(min-width: 64rem) and (pointer: fine) and (prefers-reduced-motion: no-preference)"

function onMovesChange(changed: () => void) {
  const media = matchMedia(moves)
  media.addEventListener("change", changed)
  return () => media.removeEventListener("change", changed)
}

/** The app's own background. Changing the theme only changes its colours. */
export function MovingWaves({ dark }: { dark: boolean }) {
  const { horizon, wave, crest, opacity } = dark ? waves.dark : waves.light
  const canMove = useSyncExternalStore(
    onMovesChange,
    () => matchMedia(moves).matches
  )
  // Holds still while a card is dragged, which needs every frame for itself.
  const [dragging, setDragging] = useState(false)
  useEffect(
    () =>
      monitorForElements({
        onDragStart: () => setDragging(true),
        onDrop: () => setDragging(false),
      }),
    []
  )
  const moving = canMove && !dragging
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 transition-opacity duration-700 motion-reduce:transition-none starting:opacity-0"
    >
      <GradientWaves
        horizonColor={horizon}
        waveColor={wave}
        crestColor={crest}
        opacity={opacity}
        lightMode={!dark}
        speed={0.25}
        amplitude={2.2}
        relief={1}
        lightAngle={130}
        waveScale={0.5}
        swell={30}
        turbulence={16}
        mouseInteraction={moving}
        swellOnClick={moving}
        paused={!moving}
        // Soft shapes look the same with fewer pixels, for less work.
        dpr={0.75}
      />
    </div>
  )
}
