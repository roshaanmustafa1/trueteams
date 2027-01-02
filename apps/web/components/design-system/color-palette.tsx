"use client"

import { Palette } from "lucide-react"
import { useState } from "react"
import { StateIcon } from "@/components/icons/state-icon"
import { useToast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import { PreviewSection } from "./preview-section"

const swatches = [
  ["Navy", "--navy", "bg-navy text-white"],
  ["Button hover", "--button-hover", "bg-button-hover text-white"],
  ["Royal blue (buttons)", "--royal", "bg-royal text-white"],
  ["Soft blue", "--soft-blue", "bg-soft-blue text-white"],
  ["White", "--surface", "bg-card text-foreground"],
  ["Background", "--canvas", "bg-canvas text-foreground"],
  ["Columns", "--column", "bg-column text-foreground"],
  ["Board cards", "--task", "bg-task text-foreground"],
] as const

export function ColorPalette() {
  const toast = useToast()
  const [copied, setCopied] = useState("")
  async function copyColor(name: string, token: string) {
    const value = getComputedStyle(document.documentElement)
      .getPropertyValue(token)
      .trim()
    try {
      await navigator.clipboard.writeText(value)
      setCopied(token)
      toast.add({ title: name + " copied", description: value })
    } catch {
      toast.add({
        title: "Copy unavailable",
        description: name + " · " + value,
        timeout: 0,
      })
    }
  }
  return (
    <PreviewSection title="Color palette" icon={Palette}>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-7">
        {swatches.map(([name, token, classes]) => (
          <button
            key={token}
            type="button"
            aria-label={"Copy " + name + " color"}
            onClick={() => copyColor(name, token)}
            className="group flex cursor-pointer flex-col items-center gap-2.5 rounded-xl text-xs font-medium text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <span
              className={cn(
                "grid h-20 w-full place-items-center rounded-xl border border-foreground/5 sm:h-24",
                classes
              )}
            >
              <StateIcon
                icon={copied === token ? "check" : "copy"}
                className="size-4 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 motion-safe:transition-opacity"
              />
            </span>
            {name}
          </button>
        ))}
      </div>
    </PreviewSection>
  )
}
