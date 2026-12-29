import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

type Props = Omit<ComponentProps<"input">, "type">

/** The browser's own checkbox in the brand colour. */
export function Checkbox({ className, ...props }: Props) {
  return (
    <input
      type="checkbox"
      className={cn("size-4 accent-primary", className)}
      {...props}
    />
  )
}
