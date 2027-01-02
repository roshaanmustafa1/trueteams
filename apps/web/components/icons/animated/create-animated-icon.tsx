"use client"

import {
  domAnimation,
  LazyMotion,
  useAnimationControls,
  type MotionProps,
  type Variants,
} from "motion/react"
import { useEffect, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import type { IconHub, IconState } from "./icon-state"
import {
  initialTarget,
  startFromCurrent,
  toTransformVariants,
} from "./transform-variants"

export type AnimatedIconProps = {
  hub: IconHub
  className?: string | undefined
}

function partsOf(controls: ReturnType<typeof useAnimationControls>) {
  return (variants: Variants): MotionProps => {
    const converted = startFromCurrent(toTransformVariants(variants))
    return {
      variants: converted,
      initial: initialTarget(converted),
      animate: controls,
    }
  }
}

/** An icon that plays its scene while the control around it is in use. */
export function createAnimatedIcon({
  name,
  render,
}: {
  /** As in Lucide: globals.css mirrors arrows by their class. */
  name: string
  render: (part: (variants: Variants) => MotionProps) => ReactNode
}) {
  return function AnimatedIcon({ hub, className }: AnimatedIconProps) {
    const controls = useAnimationControls()
    useEffect(() => {
      let playing: IconState | null = null
      let wanted = hub.getState()
      // A scene that has begun is played to its end.
      const play = (state: IconState) => {
        playing = state
        void controls.start(state).then(() => {
          if (playing !== state) return
          playing = null
          if (wanted !== state) play(wanted)
        })
      }
      if (wanted !== "rest") play(wanted)
      return hub.subscribe((state) => {
        wanted = state
        if (playing !== "active") play(state)
      })
    }, [hub, controls])
    return (
      <LazyMotion features={domAnimation} strict>
        <svg
          aria-hidden
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn("lucide lucide-" + name, className)}
          style={{ overflow: "visible" }}
        >
          {render(partsOf(controls))}
        </svg>
      </LazyMotion>
    )
  }
}
