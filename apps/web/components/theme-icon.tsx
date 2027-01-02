"use client"

import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { useSyncExternalStore } from "react"
import { cn } from "@/lib/utils"
import { StateIcon } from "./icons/state-icon"

const subscribe = () => () => {}

/**
 * The mode a press would switch to. The server does not know the theme, so the
 * page starts with both icons and CSS shows one of them; it never flickers.
 */
export function ThemeIcon({ className }: { className?: string }) {
  const { resolvedTheme } = useTheme()
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
  if (ready && resolvedTheme)
    return (
      <StateIcon
        icon={resolvedTheme === "dark" ? "sun" : "moon"}
        className={className}
      />
    )
  return (
    <>
      <Moon className={cn(className, "dark:hidden")} aria-hidden />
      <Sun className={cn("hidden", className, "dark:block")} aria-hidden />
    </>
  )
}
