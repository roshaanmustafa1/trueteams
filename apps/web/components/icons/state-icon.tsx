"use client"

import { MorphIcon } from "morphicons/react"
import { shapes, type Shape } from "./shapes"

/**
 * An icon that stands for a state, such as shown or hidden, and turns into the
 * next one when the state changes. With reduced motion it changes at once. The
 * control around it names it, so the icon itself is hidden from screen readers.
 */
export function StateIcon({
  icon,
  className,
}: {
  icon: Shape
  className?: string | undefined
}) {
  return (
    <MorphIcon icon={shapes[icon]} reducedMotion="user" className={className} />
  )
}
