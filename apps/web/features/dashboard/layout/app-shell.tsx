import { Dialog } from "@base-ui/react/dialog"
import { XIcon } from "@/components/icons/hover-icons"
import { useCallback, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { useWorkspace, isProjectView, tabOf } from "../context"
import { MessagingDock } from "../../messages/messaging-dock"
import { Backdrop } from "./backdrop"
import { Rail } from "./rail"
import { Header } from "./header"
import { ShellProvider } from "./shell"
import { TaskNews } from "./task-news"
import { useTranslation } from "react-i18next"

/** The header and sidebar around every page. They stay as the page changes. */
export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const [mobile, setMobile] = useState(false)
  const close = useCallback(() => setMobile(false), [])
  const show = useCallback(() => setMobile(true), [])
  const { view } = useWorkspace()
  const board = isProjectView(view)
  // Views under the task tabs keep the board's spacing, so the tabs stay put.
  const tabbed = tabOf(view) !== undefined
  const tasks = board && !tabbed
  // The task icon stays lit for the tabs above the tasks. Documents of the
  // whole workspace have an icon of their own.
  const current = typeof view === "object" ? "Kanban board" : view
  return (
    <ShellProvider>
      <Backdrop />
      {/* The sidebar is see-through, 16px from the page, so its round icons
          never read as part of what is beside them. */}
      <div className="flex min-h-svh p-[5px] lg:px-1.5">
        {/* Its buttons open over the page, which does not move. */}
        <aside className="pointer-events-none sticky top-[5px] z-20 hidden h-[calc(100svh-10px)] w-13 shrink-0 lg:flex">
          <Rail close={close} current={current} />
        </aside>
        <Dialog.Root open={mobile} onOpenChange={setMobile}>
          <Dialog.Portal>
            <Dialog.Backdrop className="fixed inset-0 z-30 bg-scrim/60 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-safe:transition-opacity motion-safe:duration-400" />
            <Dialog.Popup
              id="mobile-navigation"
              className="fixed inset-y-0 start-0 z-40 flex max-w-full bg-background data-ending-style:-translate-x-full data-starting-style:-translate-x-full motion-safe:transition-[translate] motion-safe:duration-400 motion-safe:ease-out rtl:data-ending-style:translate-x-full rtl:data-starting-style:translate-x-full"
            >
              <Dialog.Title className="sr-only">{t("Navigation")}</Dialog.Title>
              <Rail close={close} current={current} labels />
              <Dialog.Close
                aria-label={t("Close navigation")}
                className="m-2 cursor-pointer self-start p-1 text-foreground"
              >
                <XIcon className="size-5" />
              </Dialog.Close>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
        <div className="min-w-0 flex-1">
          <Header menuOpen={mobile} showMenu={show} />
          <main
            id="main-content"
            tabIndex={-1}
            className={cn(
              // Edge to edge on every page, in line with the header above, with
              // room below for the messaging bar, so it covers nothing.
              "space-y-5 px-4 pb-16 outline-none lg:pe-1",
              board ? "pt-1" : "pt-4",
              // The task board fills the screen itself, up to the outer 5px.
              tasks && "pb-0"
            )}
          >
            {children}
          </main>
        </div>
        <MessagingDock />
        <TaskNews />
      </div>
    </ShellProvider>
  )
}
