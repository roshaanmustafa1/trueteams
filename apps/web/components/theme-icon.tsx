import { Moon, Sun } from "lucide-react"
import { cn } from "@/lib/utils"

/** The mode a press would switch to. Drawn with CSS, so it never flickers. */
export function ThemeIcon({ className }: { className?: string }) {
  return (
    <>
      <Moon className={cn(className, "dark:hidden")} aria-hidden />
      <Sun className={cn("hidden", className, "dark:block")} aria-hidden />
    </>
  )
}
