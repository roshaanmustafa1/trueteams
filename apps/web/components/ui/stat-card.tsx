import { cn } from "@/lib/utils"
import { panel } from "./panel"

/** A number with its label. */
export function StatCard({
  label,
  value,
}: {
  label: string
  value: string | number
}) {
  return (
    <div className={cn(panel, "p-4 text-card-foreground")}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold tracking-tight">{value}</p>
    </div>
  )
}
