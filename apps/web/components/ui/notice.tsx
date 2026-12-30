import {
  CircleAlert,
  CircleCheck,
  Info,
  LoaderCircle,
  TriangleAlert,
} from "lucide-react"
import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

const tones = {
  error: {
    Icon: CircleAlert,
    box: "border-destructive/30 bg-destructive/10",
    icon: "text-destructive",
  },
  warning: {
    Icon: TriangleAlert,
    box: "border-warning/30 bg-warning/10",
    icon: "text-warning",
  },
  success: {
    Icon: CircleCheck,
    box: "border-success/30 bg-success/10",
    icon: "text-success",
  },
  info: { Icon: Info, box: "border-info/30 bg-info/10", icon: "text-info" },
  loading: {
    Icon: LoaderCircle,
    box: "border-info/30 bg-info/10",
    icon: "text-info motion-safe:animate-spin",
  },
}
export type NoticeTone = keyof typeof tones

/** A message about the whole form or page, announced when it appears. */
export function Notice({
  tone,
  title,
  className,
  children,
  ...props
}: Omit<ComponentProps<"div">, "title"> & {
  tone: NoticeTone
  title?: string | undefined
}) {
  const { Icon, box, icon } = tones[tone]
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm leading-6 text-card-foreground motion-safe:animate-in motion-safe:duration-200 motion-safe:fade-in",
        box,
        className
      )}
      {...props}
    >
      <Icon className={cn("mt-0.5 size-5 shrink-0", icon)} aria-hidden />
      <div className="min-w-0 wrap-anywhere">
        {title && <p className="font-semibold">{title}</p>}
        <p>{children}</p>
      </div>
    </div>
  )
}
