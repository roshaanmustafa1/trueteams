"use client"

import { Popover as Primitive } from "@base-ui/react/popover"
import { cn } from "@/lib/utils"

export const Popover = Primitive.Root
export const PopoverTrigger = Primitive.Trigger
export const PopoverClose = Primitive.Close
export const PopoverTitle = Primitive.Title

/** A small window beside its trigger that leaves the page usable. */
export function PopoverContent({
  align = "center",
  className,
  ...props
}: Omit<Primitive.Popup.Props, "className"> & {
  align?: Primitive.Positioner.Props["align"]
  className?: string
}) {
  return (
    <Primitive.Portal>
      <Primitive.Positioner className="z-50" align={align} sideOffset={8}>
        <Primitive.Popup
          className={cn(
            "max-h-(--available-height) w-72 max-w-[calc(100vw-1.5rem)] origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-3xl bg-popover text-popover-foreground shadow-raised outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-safe:transition-[opacity,scale] motion-safe:duration-250 motion-safe:ease-out",
            className
          )}
          {...props}
        />
      </Primitive.Positioner>
    </Primitive.Portal>
  )
}
