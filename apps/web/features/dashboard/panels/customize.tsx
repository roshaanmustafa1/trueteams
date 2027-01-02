import { Checkbox } from "@/components/ui/checkbox"
import { FormError } from "@/components/ui/form-error"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "../context"
import { widgets } from "../model"
import { useTranslation } from "react-i18next"
export function Customize() {
  const { t } = useTranslation()
  const { data, save, open } = useWorkspace()
  const [hidden, setHidden] = useState(data.hidden)
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  return (
    <div className="space-y-3">
      {widgets.map((w) => (
        <label key={w} className="flex cursor-pointer gap-3 text-sm">
          <Checkbox
            checked={!hidden.includes(w)}
            onChange={(event) =>
              setHidden(
                event.target.checked
                  ? hidden.filter((name) => name !== w)
                  : [...hidden, w]
              )
            }
          />
          {t(w)}
        </label>
      ))}
      {error && <FormError>{error}</FormError>}
      <div className="flex justify-end gap-2 pt-3">
        <Button variant="ghost" onClick={() => setHidden([])}>
          {t("Show all")}
        </Button>
        <Button
          loading={pending}
          disabled={hidden.length === widgets.length}
          onClick={async () => {
            setPending(true)
            const message = await save({ type: "layout", hidden }, true)
            setPending(false)
            if (message) setError(message)
            else open(null)
          }}
        >
          {t("Save layout")}
        </Button>
      </div>
    </div>
  )
}
