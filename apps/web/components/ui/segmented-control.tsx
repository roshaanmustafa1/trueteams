import type { ComponentProps, ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Button } from "./button"

/** A pill of choices, one of them pressed. */
export function SegmentedControl<T extends string | boolean>({
  options,
  value,
  onChange,
  size = "xs",
  quiet = false,
}: {
  options: readonly { value: T; label: ReactNode }[]
  value: T
  onChange: (value: T) => void
  size?: ComponentProps<typeof Button>["size"]
  /** Greys the choices that are not pressed. */
  quiet?: boolean
}) {
  return (
    <div className="flex rounded-full border bg-muted p-1">
      {options.map((option) => (
        <Button
          key={String(option.value)}
          variant="ghost"
          size={size}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "aria-pressed:bg-card aria-pressed:shadow-xs",
            quiet && "text-muted-foreground aria-pressed:text-foreground"
          )}
        >
          {option.label}
        </Button>
      ))}
    </div>
  )
}
