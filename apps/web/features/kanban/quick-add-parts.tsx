import { X } from "lucide-react"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { FileRow } from "@/components/ui/file-row"
import { cn } from "@/lib/utils"
import type { NewFile } from "../dashboard/model"

export type Option = {
  key: string
  label: string
  hint?: string
  icon: ReactNode
}

/** What can be picked for the "@" or "/" being typed. */
export function OptionList({
  label,
  options,
  current,
  onHighlight,
  onChoose,
}: {
  label: string | undefined
  options: Option[]
  current: number
  onHighlight: (index: number) => void
  onChoose: (key: string) => void
}) {
  const { t } = useTranslation()
  return (
    <ul
      id="new-card-options"
      role="listbox"
      aria-label={label}
      className="max-h-48 overflow-y-auto"
    >
      {options.map((option, index) => (
        <li
          key={option.key + option.label}
          id={"option-" + option.key}
          role="option"
          aria-selected={index === current}
          className={cn(
            "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-xs",
            index === current && "bg-accent text-accent-foreground"
          )}
          // Keeps the cursor in the title.
          onMouseDown={(event) => event.preventDefault()}
          onMouseEnter={() => onHighlight(index)}
          onClick={() => onChoose(option.key)}
        >
          {option.icon}
          {t(option.label)}
          {option.hint && (
            <span className="ms-auto text-xs text-muted-foreground">
              {option.hint}
            </span>
          )}
        </li>
      ))}
      {!options.length && (
        <li className="px-2 py-1.5 text-xs text-muted-foreground">
          {t("No match")}
        </li>
      )}
    </ul>
  )
}

/** A chosen detail, with a way to take it off that does not change its size. */
export function Removable({
  name,
  onRemove,
  className,
  children,
}: {
  name: string
  onRemove: () => void
  className?: string
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <span className={cn("group/set relative flex hover:z-10", className)}>
      {children}
      <button
        type="button"
        aria-label={t("Remove {{name}}", { name })}
        className="absolute -end-1.5 -top-1.5 grid size-4 cursor-pointer place-items-center rounded-full bg-card text-foreground opacity-0 shadow-soft group-hover/set:opacity-100 focus-visible:opacity-100 focus-visible:outline-ring touch:size-5 touch:opacity-100"
        onClick={onRemove}
      >
        <X className="size-2.5" aria-hidden />
      </button>
    </span>
  )
}

export function FileList({
  files,
  onChange,
}: {
  files: NewFile[]
  onChange: (files: NewFile[]) => void
}) {
  const { t } = useTranslation()
  return (
    <ul aria-label={t("Files")} className="space-y-1">
      {files.map((file, index) => (
        <li key={index}>
          <FileRow
            nested
            file={file}
            onRemove={() => onChange(files.filter((_, i) => i !== index))}
          />
        </li>
      ))}
    </ul>
  )
}
