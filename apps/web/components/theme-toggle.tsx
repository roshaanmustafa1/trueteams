"use client"

import { ThemeIcon } from "@/components/theme-icon"
import { useTranslation } from "react-i18next"
import { useThemeToggle } from "@/hooks/use-theme-toggle"
import { Button } from "./ui/button"

/** One icon that swaps between light and dark. */
export function ThemeToggle() {
  const { t } = useTranslation()
  const toggleTheme = useThemeToggle()
  return (
    <Button
      size="icon-sm"
      variant="outline"
      aria-label={t("Color theme")}
      onClick={toggleTheme}
    >
      <ThemeIcon />
    </Button>
  )
}
