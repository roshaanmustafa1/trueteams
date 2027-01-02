import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

const tones = {
  primary: "bg-button text-button-foreground",
  success: "bg-solid-success text-white",
  danger: "bg-solid-danger text-white",
  muted: "bg-muted text-muted-foreground",
}

/** A word or two in a pill, such as a role or a state. */
export function Badge({
  tone = "primary",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: keyof typeof tones }) {
  return (
    <span
      className={cn(
        "w-fit rounded-full px-2.5 py-0.5 text-[0.6875rem] leading-4 font-semibold",
        tones[tone],
        className
      )}
      {...props}
    />
  )
}

/**
 * The red count on an icon, and nothing at zero. The control around it needs
 * the number in its own name.
 */
export function AlertCount({
  count,
  className,
}: {
  count: number
  className?: string | undefined
}) {
  if (count < 1) return null
  return (
    <CountBadge
      aria-hidden
      className={cn("h-4 min-w-4 bg-solid-danger px-1 text-white", className)}
    >
      {count > 99 ? "99+" : count}
    </CountBadge>
  )
}

/** A circle for one or two digits; it stretches for longer counts. */
export function CountBadge({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "grid h-4.5 min-w-4.5 shrink-0 place-items-center rounded-full bg-button px-0.5 text-[10px] leading-none font-semibold text-button-foreground tabular-nums",
        className
      )}
      {...props}
    />
  )
}
