import type { ComponentProps, ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Button } from "./button"
import { Tooltip } from "./tooltip"

/** A pill of choices, one of them pressed. */
export function SegmentedControl<T extends string | boolean>({
  options,
  value,
  onChange,
  size = "xs",
  quiet = false,
  label,
}: {
  /** An icon-only choice needs a hint, and a name if the hint is not enough. */
  options: readonly {
    value: T
    label: ReactNode
    hint?: string
    name?: string
  }[]
  /** Undefined while the choice is not known yet. */
  value: T | undefined
  /** Also gets the button that was pressed. */
  onChange: (value: T, button: HTMLElement) => void
  size?: ComponentProps<typeof Button>["size"]
  /** Greys the choices that are not pressed. */
  quiet?: boolean
  /** Names the group for screen readers. */
  label?: string
}) {
  return (
    <div
      {...(label && { "aria-label": label })}
      {...(label && { role: "group" })}
      className="flex rounded-full bg-muted p-1"
    >
      {options.map((option) => {
        const button = (
          <Button
            key={String(option.value)}
            type="button"
            variant="ghost"
            size={size}
            aria-pressed={value === option.value}
            aria-label={option.name ?? option.hint}
            onClick={(event) => onChange(option.value, event.currentTarget)}
            className={cn(
              "aria-pressed:bg-card aria-pressed:shadow-soft",
              quiet && "text-muted-foreground aria-pressed:text-foreground"
            )}
          >
            {option.label}
          </Button>
        )
        return option.hint ? (
          <Tooltip key={String(option.value)} content={option.hint}>
            {button}
          </Tooltip>
        ) : (
          button
        )
      })}
    </div>
  )
}
