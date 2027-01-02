"use client"

import { Collapsible } from "@base-ui/react/collapsible"
import { useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"

/** A section that slides and fades open, and closed again, instead of popping. */
export function Reveal({
  open,
  id,
  className,
  children,
}: {
  open: boolean
  /** Names the part that changes height, for whoever measures it. */
  id?: string
  /**
   * For a margin below: the wrapper has no box, so a parent's spacing does
   * not reach this. The margin closes together with the section.
   */
  className?: string
  children: ReactNode
}) {
  // Clipped only while it moves, so menus inside can reach past its edges.
  const [settled, setSettled] = useState(open)
  if (!open && settled) setSettled(false)
  return (
    <Collapsible.Root open={open} className="contents">
      <Collapsible.Panel
        id={id}
        onTransitionEnd={(event) => {
          if (open && event.target === event.currentTarget) setSettled(true)
        }}
        className={cn(
          "h-(--collapsible-panel-height) data-ending-style:mb-0! data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:mb-0! data-starting-style:h-0 data-starting-style:opacity-0 motion-safe:transition-[height,margin,opacity] motion-safe:duration-400 motion-safe:ease-out",
          !settled && "motion-safe:overflow-clip",
          className
        )}
      >
        {children}
      </Collapsible.Panel>
    </Collapsible.Root>
  )
}
