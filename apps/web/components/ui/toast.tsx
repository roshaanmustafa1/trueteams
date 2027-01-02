"use client"

import { Toast } from "@base-ui/react/toast"
import { XIcon } from "@/components/icons/hover-icons"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "./button"

type ToastData = {
  /** A picture before the words. */
  mark?: ReactNode
}
export const useToast = () => Toast.useToastManager<ToastData>()

function ToastList() {
  const { t } = useTranslation()
  const { toasts } = useToast()
  return (
    <Toast.Portal>
      {/* Under the header, on the side of its bell. */}
      <Toast.Viewport className="fixed inset-x-4 top-15 z-50 flex flex-col gap-2 sm:start-auto sm:w-80">
        {toasts.map((toast) => (
          <Toast.Root
            key={toast.id}
            toast={toast}
            className="flex items-center gap-3 rounded-2xl bg-popover p-3 text-sm text-popover-foreground shadow-raised data-ending-style:opacity-0 data-limited:hidden data-starting-style:-translate-y-2 data-starting-style:opacity-0 motion-safe:transition-[opacity,translate] motion-safe:duration-400"
          >
            {toast.data?.mark}
            <div className="min-w-0 flex-1 wrap-anywhere">
              <Toast.Title className="font-medium" />
              {toast.description && (
                <Toast.Description className="line-clamp-2 text-muted-foreground" />
              )}
            </div>
            {toast.actionProps && (
              <Toast.Action render={<Button variant="secondary" size="xs" />} />
            )}
            <Toast.Close
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("Dismiss notification")}
                />
              }
            >
              <XIcon />
            </Toast.Close>
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </Toast.Portal>
  )
}

export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <Toast.Provider>
      {children}
      <ToastList />
    </Toast.Provider>
  )
}
