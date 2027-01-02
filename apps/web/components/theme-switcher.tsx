"use client"

import { MonitorIcon, MoonIcon, SunIcon } from "@/components/icons/hover-icons"
import { useTheme } from "next-themes"
import { useSyncExternalStore } from "react"
import { SegmentedControl } from "./ui/segmented-control"
import { useTranslation } from "react-i18next"
import { changeTheme } from "@/lib/theme-transition"

const modes = [
  { label: "Light", value: "light", icon: SunIcon },
  { label: "Dark", value: "dark", icon: MoonIcon },
  { label: "System", value: "system", icon: MonitorIcon },
]
const subscribe = () => () => {}

export function ThemeSwitcher() {
  const { t } = useTranslation()
  const { theme, setTheme } = useTheme()
  const current = useSyncExternalStore(
    subscribe,
    () => theme,
    () => undefined
  )
  return (
    <SegmentedControl
      quiet
      size="icon-sm"
      label={t("Color theme")}
      options={modes.map(({ label, value, icon: Icon }) => ({
        value,
        label: <Icon aria-hidden />,
        hint: t(label),
        name: t("{{name}} theme", { name: t(label) }),
      }))}
      value={current}
      onChange={(value, button) => changeTheme(setTheme, value, button)}
    />
  )
}
