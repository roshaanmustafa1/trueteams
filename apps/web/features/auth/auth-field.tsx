"use client"

import { CircleAlert, Eye, EyeOff } from "lucide-react"
import { useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { FieldName } from "./auth-validation"

/** One labelled box. Each password box shows or hides only its own text. */
export function AuthField({
  name,
  label,
  type,
  autoComplete,
  placeholder,
  hint,
  error,
  maxLength,
  readOnly,
  aside,
  className,
  onEdit,
}: {
  name: FieldName
  label: string
  type: string
  autoComplete: string
  placeholder: string
  hint?: string | undefined
  error?: string | undefined
  maxLength?: number | undefined
  readOnly: boolean
  aside?: ReactNode
  className?: string | undefined
  onEdit: () => void
}) {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(false)
  const password = type === "password"
  const note = error ?? hint
  return (
    <div className={cn("min-w-0 space-y-2", className)}>
      <div className="flex items-center justify-between gap-3 text-sm">
        <label htmlFor={name} className="font-medium">
          {t(label)}
        </label>
        {aside}
      </div>
      <div className="relative">
        <Input
          id={name}
          name={name}
          required
          readOnly={readOnly}
          maxLength={maxLength}
          placeholder={t(placeholder)}
          onChange={onEdit}
          className={cn(
            "h-[3.25rem] rounded-full border-border bg-card px-4 shadow-xs transition-[border-color,box-shadow,opacity] placeholder:text-muted-foreground/50 read-only:opacity-60 focus-visible:border-foreground/40 focus-visible:ring-4 focus-visible:ring-foreground/10 focus-visible:ring-offset-0 aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/20",
            password && "pe-12"
          )}
          type={password && visible ? "text" : type}
          autoComplete={autoComplete}
          aria-describedby={note ? name + "-note" : undefined}
          aria-invalid={error ? true : undefined}
        />
        {password && (
          <button
            type="button"
            aria-label={t("Show password")}
            aria-pressed={visible}
            aria-controls={name}
            onClick={() => setVisible(!visible)}
            className="absolute inset-y-0 end-0 grid w-12 cursor-pointer place-items-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-ring"
          >
            {visible ? (
              <EyeOff className="size-4" aria-hidden />
            ) : (
              <Eye className="size-4" aria-hidden />
            )}
          </button>
        )}
      </div>
      {note && (
        <p
          id={name + "-note"}
          className={cn(
            "flex items-start gap-1.5 text-xs leading-4",
            error ? "font-medium text-destructive" : "text-muted-foreground"
          )}
        >
          {error && <CircleAlert className="size-4 shrink-0" aria-hidden />}
          {t(note)}
        </p>
      )}
    </div>
  )
}
