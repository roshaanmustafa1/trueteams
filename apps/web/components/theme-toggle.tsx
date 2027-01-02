"use client"

import { ThemeIcon } from "@/components/theme-icon"
import { useTranslation } from "react-i18next"
import { useThemeToggle } from "@/hooks/use-theme-toggle"
import { Button } from "./ui/button"

/** One icon that swaps between light and dark. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const { t } = useTranslation()
  const toggleTheme = useThemeToggle()
  return (
    <Button
      size="icon-sm"
      variant="outline"
      className={className}
      aria-label={t("Color theme")}
      onClick={toggleTheme}
    >
      <ThemeIcon />
    </Button>
  )
}
