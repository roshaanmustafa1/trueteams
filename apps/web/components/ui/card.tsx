import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"
import { panel } from "./panel"

/** A titled panel. The title is an English key and is translated here. */
export function Card({
  title,
  action,
  children,
  className,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  const { t } = useTranslation()
  return (
    <section className={cn(panel, "min-w-0 px-5 pb-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 py-4">
        <h2 className="font-semibold tracking-tight">{t(title)}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}
