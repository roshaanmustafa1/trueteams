import { Paperclip, X } from "lucide-react"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { fileSize } from "@/lib/files"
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
            "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm",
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

export type Chip = { key: string; label: string; remove: () => void }

/** The details chosen so far, each with a way to take it off. */
export function ChipList({
  chips,
  onRemoved,
}: {
  chips: Chip[]
  onRemoved: () => void
}) {
  const { t } = useTranslation()
  return (
    <ul aria-label={t("Card details")} className="flex flex-wrap gap-1">
      {chips.map((chip) => (
        <li
          key={chip.key}
          className="flex items-center gap-1 rounded-full bg-muted py-0.5 ps-2 pe-1 text-xs"
        >
          {chip.label}
          <button
            type="button"
            aria-label={t("Remove {{name}}", { name: chip.label })}
            className="cursor-pointer rounded-full p-0.5 focus-visible:outline-ring"
            onClick={() => {
              chip.remove()
              onRemoved()
            }}
          >
            <X className="size-3" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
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
        <li
          key={index}
          className="flex items-center gap-2 rounded-full border bg-card py-1 ps-3 pe-2 text-xs"
        >
          <Paperclip className="size-3.5 shrink-0" aria-hidden />
          <span className="min-w-0 flex-1 truncate">{file.name}</span>
          <span className="text-muted-foreground">{fileSize(file.size)}</span>
          <button
            type="button"
            aria-label={t("Remove {{name}}", { name: file.name })}
            className="cursor-pointer rounded-full p-0.5 focus-visible:outline-ring"
            onClick={() => onChange(files.filter((_, i) => i !== index))}
          >
            <X className="size-3" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  )
}
