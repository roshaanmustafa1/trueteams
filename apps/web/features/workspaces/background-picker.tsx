import { Check, LoaderCircle } from "lucide-react"
import { useCallback, useEffect, useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"
import {
  BACKGROUND_LIMIT,
  backgroundSchema,
  type BackgroundRecord,
} from "@trueteams/api-contracts"
import { ImagePlusIcon, Trash2Icon } from "@/components/icons/hover-icons"
import { FormError } from "@/components/ui/form-error"
import { useObjectUrl } from "@/hooks/use-object-url"
import { base64Of, readDataUrl } from "@/lib/files"
import { cn } from "@/lib/utils"
import { toWebp } from "@/lib/webp"
import { connected, requestJson, requestVoid } from "../api/client"
import { useActions, useBasics } from "../dashboard/context"
import {
  backgroundKey,
  backgroundsPath,
  chooseBackground,
  wavesCss,
  requestBackground,
  useBackground,
  type Background,
} from "../dashboard/layout/background"
import { PictureLook } from "./picture-look"

const tile =
  "relative grid h-16 w-24 cursor-pointer place-items-center overflow-hidden rounded-xl border border-transparent bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"

function Choice({
  name,
  chosen,
  onChoose,
  children,
}: {
  name: string
  chosen: boolean
  onChoose: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={name}
      aria-pressed={chosen}
      title={name}
      onClick={onChoose}
      className={cn(
        tile,
        "shadow-soft",
        chosen && "border-primary ring-2 ring-primary/40"
      )}
    >
      {children}
      {chosen && (
        <span className="absolute grid size-6 place-items-center rounded-full bg-button text-button-foreground shadow-sm">
          <Check className="size-3.5" aria-hidden />
        </span>
      )}
    </button>
  )
}

/** Fills a tile with the background of the mode that is on. */
function Fill({ light, dark }: { light: string; dark: string }) {
  return (
    <>
      <span
        className="absolute inset-0 dark:hidden"
        style={{ background: light }}
      />
      <span
        className="absolute inset-0 hidden dark:block"
        style={{ background: dark }}
      />
    </>
  )
}

function Picture({ workspace, id }: { workspace: string; id: string }) {
  const load = useCallback(
    () => requestBackground(workspace, id),
    [workspace, id]
  )
  const { url } = useObjectUrl(load)
  return (
    url && (
      // eslint-disable-next-line @next/next/no-img-element -- bytes from the API
      <img
        src={url}
        alt=""
        className="absolute inset-0 size-full object-cover"
      />
    )
  )
}

/** The background of the app: its own, or up to three pictures. */
export function BackgroundPicker() {
  const { t } = useTranslation()
  const { workspace, viewer } = useBasics()
  const { notify } = useActions()
  const current = useBackground(viewer.id)
  const key = backgroundKey(current)
  const [pictures, setPictures] = useState<BackgroundRecord[]>()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const path = backgroundsPath(workspace.id)
  const say = (reason: unknown) =>
    setError(
      reason instanceof Error ? reason.message : "Could not save the picture."
    )

  useEffect(() => {
    if (!connected) return
    const stop = new AbortController()
    requestJson(path, backgroundSchema.array(), { signal: stop.signal })
      .then(setPictures)
      .catch((reason: unknown) => {
        if (!stop.signal.aborted) say(reason)
      })
    return () => stop.abort()
  }, [path])

  const choose = (next: Background) => chooseBackground(viewer.id, next)
  async function run(work: () => Promise<void>) {
    setPending(true)
    setError("")
    await work().then(() => notify(t("Changes saved")), say)
    setPending(false)
  }
  const upload = (file: File) =>
    run(async () => {
      const webp = await toWebp(file)
      const data = base64Of(await readDataUrl(webp))
      const saved = await requestJson(path, backgroundSchema, {
        body: { data },
      })
      setPictures((now) => [...(now ?? []), saved])
      choose({ kind: "picture", id: saved.id })
    })
  const remove = (id: string) =>
    run(async () => {
      await requestVoid(path + "/" + id, { method: "DELETE" })
      setPictures((now) => now?.filter((picture) => picture.id !== id))
      if (key === id) choose({ kind: "default" })
    })

  // Without the API there are no pictures, so nothing to choose between.
  if (!connected) return null
  return (
    <div className="space-y-4 border-t p-5 text-sm">
      <p className="font-medium">{t("Background")}</p>
      <div
        role="group"
        aria-label={t("Background")}
        className="flex flex-wrap gap-3"
      >
        <Choice
          name={t("Default")}
          chosen={key === "default"}
          onChoose={() => choose({ kind: "default" })}
        >
          <Fill light={wavesCss("light")} dark={wavesCss("dark")} />
        </Choice>
      </div>
      {pictures && (
        <div
          role="group"
          aria-label={t("Your pictures")}
          aria-busy={pending}
          className="space-y-2"
        >
          <p className="text-xs text-muted-foreground">
            {t("Your pictures, {{count}} of {{limit}}", {
              count: pictures.length,
              limit: BACKGROUND_LIMIT,
            })}
          </p>
          <div className="flex flex-wrap gap-3">
            {pictures.map(({ id }, index) => {
              const name = t("Picture {{number}}", { number: index + 1 })
              return (
                <div key={id} className="relative">
                  <Choice
                    name={name}
                    chosen={key === id}
                    onChoose={() => choose({ kind: "picture", id })}
                  >
                    <Picture workspace={workspace.id} id={id} />
                  </Choice>
                  <button
                    type="button"
                    aria-label={t("Remove") + " " + name}
                    title={t("Remove")}
                    disabled={pending}
                    onClick={() => void remove(id)}
                    className="absolute -end-2 -top-2 grid size-6 cursor-pointer place-items-center rounded-full bg-card text-destructive shadow-soft hover:bg-muted focus-visible:outline-ring disabled:opacity-50"
                  >
                    <Trash2Icon className="size-3.5" />
                  </button>
                </div>
              )
            })}
            {pictures.length < BACKGROUND_LIMIT && (
              <label
                className={cn(
                  tile,
                  "gap-1 border-dashed border-input bg-transparent text-xs font-medium text-muted-foreground hover:bg-muted has-focus-visible:ring-2 has-focus-visible:ring-ring has-disabled:cursor-progress has-disabled:opacity-50"
                )}
              >
                <span className="grid justify-items-center gap-1">
                  {pending ? (
                    <LoaderCircle
                      className="size-4.5 motion-safe:animate-spin"
                      aria-hidden
                    />
                  ) : (
                    <ImagePlusIcon className="size-4.5" />
                  )}
                  {t(pending ? "Saving…" : "Add picture")}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  disabled={pending}
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    event.target.value = ""
                    if (file) void upload(file)
                  }}
                />
              </label>
            )}
          </div>
        </div>
      )}
      {current.kind === "picture" ? (
        <PictureLook />
      ) : (
        <p className="text-xs text-muted-foreground">
          {t("Choose a picture to set its blur and overlay.")}
        </p>
      )}
      {error && <FormError>{t(error)}</FormError>}
    </div>
  )
}
