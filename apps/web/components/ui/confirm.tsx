"use client"

import { AlertDialog } from "@base-ui/react/alert-dialog"
import { useCallback, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "./button"

export type ConfirmRequest = {
  /** The question, already translated. */
  title: string
  /** The button that goes ahead. */
  action: string
  /** The button that does not; "Cancel" by default. */
  cancel?: string
}

/**
 * Asks before something that cannot be undone. Render the returned dialog
 * inside any popup that asks, so that answering does not close the popup.
 */
export function useConfirm() {
  const { t } = useTranslation()
  const [request, setRequest] = useState<ConfirmRequest>()
  const [open, setOpen] = useState(false)
  const answer = useRef<((yes: boolean) => void) | undefined>(undefined)
  const confirm = useCallback(
    (next: ConfirmRequest) =>
      new Promise<boolean>((resolve) => {
        answer.current?.(false)
        answer.current = resolve
        setRequest(next)
        setOpen(true)
      }),
    []
  )
  function settle(yes: boolean) {
    setOpen(false)
    answer.current?.(yes)
    answer.current = undefined
  }
  const dialog = request && (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) settle(false)
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Backdrop
          // Also over the popup that asked.
          forceRender
          className="fixed inset-0 z-50 bg-scrim/60 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-safe:transition-opacity motion-safe:duration-250"
        />
        <AlertDialog.Popup className="fixed inset-x-4 top-1/2 z-50 mx-auto max-w-sm -translate-y-1/2 space-y-5 rounded-3xl bg-popover p-6 text-popover-foreground shadow-raised outline-none data-ending-style:opacity-0 data-starting-style:opacity-0 motion-safe:transition-opacity motion-safe:duration-250">
          <AlertDialog.Title className="text-sm leading-6 font-medium wrap-anywhere">
            {request.title}
          </AlertDialog.Title>
          <div className="flex flex-wrap justify-end gap-2">
            <AlertDialog.Close render={<Button variant="outline" size="sm" />}>
              {request.cancel ?? t("Cancel")}
            </AlertDialog.Close>
            <Button
              variant="destructive"
              size="sm"
              className="bg-destructive text-card hover:bg-destructive/90"
              onClick={() => settle(true)}
            >
              {request.action}
            </Button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
  return [confirm, dialog] as const
}
