import { useTheme } from "next-themes"
import type { MouseEvent } from "react"
import { changeTheme } from "@/lib/theme-transition"

/** Swaps light and dark, spreading out from the button that was pressed. */
export function useThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  return (event: MouseEvent<HTMLElement>) =>
    changeTheme(
      setTheme,
      resolvedTheme === "dark" ? "light" : "dark",
      event.currentTarget
    )
}
