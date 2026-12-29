"use client"

import { ThemeIcon } from "@/components/theme-icon"
import { useThemeToggle } from "@/hooks/use-theme-toggle"

export function ThemeButton() {
  const toggleTheme = useThemeToggle()
  return (
    <button
      type="button"
      aria-label="Switch between light and dark"
      onClick={toggleTheme}
      className="btn btn-glass !min-h-9 !w-9 !px-0"
    >
      <ThemeIcon className="size-4" />
    </button>
  )
}
