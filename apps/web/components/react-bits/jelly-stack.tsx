// Based on JellyRadio from React Bits (https://reactbits.dev), MIT + Commons
// Clause, (c) David Haz. Here it is a column of round buttons, and it only moves
// them: they keep their own colours and meaning.
"use client"

import { LazyMotion, MotionConfig, type Transition } from "motion/react"
import * as m from "motion/react-m"
import type { ReactNode } from "react"
import { loadMotion } from "./load-motion"

/** How much the chosen button grows. */
const SWELL = 0.2
/** How much its neighbours give up. */
const SHRINK = 0.05
/** How far they move: half of what the 36px button grows, and 6px more. */
const PUSH = (36 * SWELL) / 2 + 6
const STIFFNESS = 580
/** Seconds before each next neighbour follows. */
const STAGGER = 0.022

const spring = (stiffness: number, mass: number, bounce: number) => ({
  type: "spring" as const,
  stiffness,
  damping: 2 * Math.sqrt(stiffness * mass) * (1 - bounce),
  mass,
})

/** Wider before it is taller, which is what makes it look like jelly. */
function transition(far: number): Transition {
  const stiffness = STIFFNESS * (1 - 0.12 * Math.min(far, 3))
  const delay = far * STAGGER
  return {
    y: { ...spring(stiffness, 0.9, 0.25), delay },
    scaleX: { ...spring(stiffness * 1.24, 0.8, 0.55), delay },
    scaleY: { ...spring(stiffness * 0.86, 0.95, 0.25), delay: delay + 0.032 },
  }
}

export function JellyStack({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadMotion} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  )
}

/** One 36px button, which may open sideways: it grows from its round end. */
export function JellyItem({
  offset,
  children,
}: {
  /** Places below the chosen button; undefined when none is chosen. */
  offset: number | undefined
  children: ReactNode
}) {
  const far = Math.abs(offset ?? 0)
  const scale =
    offset === undefined ? 1 : far === 0 ? 1 + SWELL : 1 - SHRINK / far
  return (
    <m.div
      className="w-max origin-[18px_50%] rtl:origin-[calc(100%-18px)_50%]"
      // Already in place when the page opens; only a change moves.
      initial={false}
      animate={{
        y: Math.sign(offset ?? 0) * PUSH * (far < 2 ? 1 : 0.72),
        scaleX: scale,
        scaleY: scale,
      }}
      transition={transition(far)}
    >
      {children}
    </m.div>
  )
}
