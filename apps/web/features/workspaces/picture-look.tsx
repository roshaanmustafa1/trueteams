import { useTheme } from "next-themes"
import { useId, useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { useBasics } from "../dashboard/context"
import {
  defaultLooks,
  hexColor,
  savePictureLooks,
  usePictureLooks,
  type PictureLook as Look,
} from "../dashboard/layout/background"

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid items-center gap-x-4 gap-y-2 sm:grid-cols-[9rem_minmax(0,1fr)]">
      <span className="text-muted-foreground">{label}</span>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  )
}

function Slider({
  label,
  value,
  shown,
  max,
  step,
  onChange,
}: {
  label: string
  value: number
  /** The value as people read it. */
  shown: string
  max: number
  step: number
  onChange: (value: number) => void
}) {
  const id = useId()
  return (
    <div className="grid items-center gap-x-4 gap-y-2 sm:grid-cols-[9rem_minmax(0,1fr)]">
      <label htmlFor={id} className="text-muted-foreground">
        {label}
      </label>
      <div className="flex items-center gap-3">
        <input
          id={id}
          type="range"
          min={0}
          max={max}
          step={step}
          value={value}
          aria-valuetext={shown}
          onChange={(event) => onChange(event.target.valueAsNumber)}
          className="h-6 min-w-0 flex-1 cursor-pointer rounded-full accent-primary focus-visible:outline-ring"
        />
        <span aria-hidden className="w-11 text-end font-medium tabular-nums">
          {shown}
        </span>
      </div>
    </div>
  )
}

/** A colour to pick or to write; what is not a colour yet changes nothing. */
function ColorField({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  const { t } = useTranslation()
  // What is being written, until the field is left.
  const [draft, setDraft] = useState<string>()
  return (
    <>
      <input
        type="color"
        aria-label={t("Custom color")}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-12 cursor-pointer rounded-lg bg-transparent focus-visible:outline-ring"
      />
      <Input
        aria-label={t("Color code")}
        aria-invalid={draft !== undefined && !hexColor(draft)}
        value={draft ?? value}
        maxLength={7}
        spellCheck={false}
        autoComplete="off"
        onChange={(event) => {
          setDraft(event.target.value)
          const color = hexColor(event.target.value)
          if (color) onChange(color)
        }}
        onBlur={() => setDraft(undefined)}
        className="h-9 w-28"
      />
    </>
  )
}

/** Handles for how the picture looks; the page behind follows as they move. */
export function PictureLook() {
  const { t } = useTranslation()
  const mode = useTheme().resolvedTheme === "dark" ? "dark" : "light"
  const { viewer } = useBasics()
  const looks = usePictureLooks(viewer.id)
  const look = looks[mode]
  const change = (part: Partial<Look>) =>
    savePictureLooks(viewer.id, { ...looks, [mode]: { ...look, ...part } })
  return (
    <div role="group" aria-label={t("Picture look")} className="space-y-4">
      <p className="text-xs text-muted-foreground">
        {t(
          mode === "light"
            ? "For light mode. Dark mode has its own."
            : "For dark mode. Light mode has its own."
        )}
      </p>
      <Slider
        label={t("Blur")}
        value={look.blur}
        shown={look.blur + "px"}
        max={30}
        step={1}
        onChange={(blur) => change({ blur })}
      />
      <Slider
        label={t("Overlay")}
        value={look.overlay}
        shown={look.overlay + "%"}
        max={100}
        step={5}
        onChange={(overlay) => change({ overlay })}
      />
      <Row label={t("Overlay color")}>
        <SegmentedControl
          label={t("Overlay color")}
          value={look.color}
          onChange={(color) => change({ color })}
          options={[
            { value: "#000000", label: t("Black") },
            { value: "#f7f8fa", label: t("White") },
            { value: "#030818", label: t("Navy") },
          ]}
        />
        <ColorField
          value={look.color}
          onChange={(color) => change({ color })}
        />
      </Row>
      <Row label={t("Text on the page")}>
        <SegmentedControl
          label={t("Text on the page")}
          value={look.text}
          onChange={(text) => change({ text })}
          options={[
            { value: "auto", label: t("Auto") },
            { value: "black", label: t("Black") },
            { value: "white", label: t("White") },
          ]}
        />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ms-auto"
          onClick={() => change(defaultLooks[mode])}
        >
          {t("Reset")}
        </Button>
      </Row>
    </div>
  )
}
