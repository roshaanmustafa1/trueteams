import { FormError } from "@/components/ui/form-error"
import { useState, type FormEvent } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useActions } from "../dashboard/context"
import { LIST_NAME_LIMIT } from "../dashboard/data/projects"
import { useTranslation } from "react-i18next"

/** Adds a column of its own to the project's board. */
export function AddList({ project }: { project: string }) {
  const { t } = useTranslation()
  const { save } = useActions()
  const [adding, setAdding] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  function close() {
    setAdding(false)
    setError("")
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = new FormData(event.currentTarget)
    setPending(true)
    const message = await save(
      {
        type: "add-list",
        id: project,
        name: String(form.get("name")),
      },
      true
    )
    setPending(false)
    if (message) setError(message)
    else close()
  }
  if (!adding)
    return (
      // As wide as the open button, so the board does not grow under the mouse.
      <div className="min-w-44 self-start">
        <Button
          size="xs"
          variant="outline"
          className="group/add gap-0 px-[5px]"
          onClick={() => setAdding(true)}
        >
          <Plus aria-hidden />
          {/* Slides open on hover or keyboard focus; always read aloud. */}
          <span className="grid grid-cols-[0fr] opacity-0 group-hover/add:grid-cols-[1fr] group-hover/add:opacity-100 group-focus-visible/add:grid-cols-[1fr] group-focus-visible/add:opacity-100 motion-safe:transition-[grid-template-columns,opacity] motion-safe:duration-200 motion-safe:ease-out">
            <span className="overflow-hidden">
              <span className="px-1.5">{t("Add Another List")}</span>
            </span>
          </span>
        </Button>
      </div>
    )
  return (
    <form
      aria-label={t("Add another list")}
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !pending) close()
      }}
      className="grid w-64 gap-2 self-start rounded-2xl bg-card p-2.5 shadow-soft motion-safe:animate-in motion-safe:duration-400 motion-safe:fade-in"
    >
      <Input
        name="name"
        className="h-8 sm:text-xs"
        aria-label={t("List name")}
        placeholder={t("List name")}
        required
        maxLength={LIST_NAME_LIMIT}
        autoFocus
      />
      {error && <FormError>{error}</FormError>}
      <div className="flex gap-2">
        <Button size="xs" type="submit" loading={pending}>
          {pending ? t("Adding…") : t("Add list")}
        </Button>
        <Button
          size="xs"
          type="button"
          variant="ghost"
          disabled={pending}
          onClick={close}
        >
          {t("Cancel")}
        </Button>
      </div>
    </form>
  )
}
