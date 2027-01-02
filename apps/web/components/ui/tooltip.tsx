"use client"

import { Tooltip as Primitive } from "@base-ui/react/tooltip"
import { useId, useState, type ReactElement, type ReactNode } from "react"

/**
 * An instant label beside a control. It is portalled, so a scrolling parent
 * cannot clip it. The control keeps its own accessible name.
 */
export function Tooltip({
  children,
  content,
  side = "top",
  describes = false,
}: {
  children: ReactElement<Record<string, unknown>>
  content: ReactNode
  side?: "right" | "top"
  /** The content says more than the control's name, so it is read aloud. */
  describes?: boolean
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  return (
    <Primitive.Root open={open} onOpenChange={setOpen}>
      <Primitive.Trigger
        delay={0}
        render={children}
        {...(describes && open && { "aria-describedby": id })}
      />
      <Primitive.Portal>
        <Primitive.Positioner side={side} sideOffset={8} className="z-50">
          <Primitive.Popup
            {...(describes && { id, role: "tooltip" })}
            className="max-w-xs rounded-md bg-foreground px-2 py-1 text-xs font-medium text-background shadow-raised"
          >
            {content}
          </Primitive.Popup>
        </Primitive.Positioner>
      </Primitive.Portal>
    </Primitive.Root>
  )
}
