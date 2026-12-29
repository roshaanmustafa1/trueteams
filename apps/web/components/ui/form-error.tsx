import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

/** Why something failed, announced to screen readers when it appears. */
export function FormError({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      role="alert"
      className={cn("text-sm text-destructive", className)}
      {...props}
    />
  )
}
