import { Search } from "lucide-react"
import { cn } from "@/lib/utils"
import { Input } from "./input"

/** A search field with its icon. The label is also the placeholder. */
export function SearchInput({
  label,
  value,
  onChange,
  className,
  inputClassName,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  /** Places and sizes the whole field. */
  className?: string
  inputClassName?: string
}) {
  return (
    <div className={cn("relative", className)}>
      <Search
        aria-hidden
        className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        aria-label={label}
        placeholder={label}
        className={cn("ps-9", inputClassName)}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}
