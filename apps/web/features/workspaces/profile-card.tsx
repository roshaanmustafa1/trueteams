import { FormError } from "@/components/ui/form-error"
import { currentLocale } from "@/lib/i18n"
import { LoaderCircle } from "lucide-react"
import { useEffect, useState, type ChangeEvent } from "react"
import { CameraIcon, Trash2Icon } from "@/components/icons/hover-icons"
import { Button } from "@/components/ui/button"
import {
  authStatusSchema,
  sessionSchema,
  type Session,
} from "@trueteams/api-contracts"
import { thumbnail } from "@/lib/webp"
import { connected, requestJson } from "../api/client"
import { useWorkspace } from "../dashboard/context"
import { roleName } from "../dashboard/modules"
import { Avatar } from "@/components/ui/avatar"
import { RecordForm } from "../views/record-form"
import { SettingsSection } from "./settings-section"
import { useTranslation } from "react-i18next"

type Account = Session["user"]

export function ProfileCard() {
  const { t } = useTranslation()
  const { data, save } = useWorkspace()
  const { viewer, preferences } = data
  const [account, setAccount] = useState<Account>()
  const [pending, setPending] = useState<"photo" | "remove">()
  const [error, setError] = useState("")
  useEffect(() => {
    if (!connected) return
    let active = true
    requestJson("/api/auth/get-session", sessionSchema)
      .then((session) => {
        if (active) setAccount(session?.user)
      })
      // The rest of the card still works without these details.
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  async function setImage(
    what: "photo" | "remove",
    image: () => Promise<string | null>
  ) {
    setPending(what)
    setError("")
    try {
      await requestJson("/api/auth/update-user", authStatusSchema, {
        body: { image: await image() },
      })
      // Saving the unchanged preferences reloads the members with the photo.
      setError((await save({ type: "preferences", preferences }, true)) ?? "")
    } catch (reason) {
      setError(
        reason instanceof Error
          ? t(reason.message)
          : t("Could not save the photo.")
      )
    }
    setPending(undefined)
  }

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (file) void setImage("photo", () => thumbnail(file))
  }

  const details = [
    [
      t("Email status"),
      account && t(account.emailVerified ? "Verified" : "Not verified"),
    ],
    [t("Role"), t(roleName(viewer.role))],
    [t("Workspace"), data.workspace.name],
    [
      t("Member since"),
      account &&
        new Date(account.createdAt).toLocaleDateString(currentLocale(), {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
    ],
  ].filter((row): row is [string, string] => Boolean(row[1]))

  return (
    <SettingsSection
      title={t("Profile")}
      description={t("Your photo, name and account details.")}
    >
      <div className="h-20 bg-linear-to-r from-primary/80 to-primary/30" />
      <div className="text-sm">
        <div className="flex flex-wrap items-end gap-4 px-5">
          <Avatar
            member={viewer}
            className="-mt-10 size-20 text-2xl shadow-raised ring-4 ring-card"
          />
          <div className="me-auto min-w-0 pt-3">
            <p className="text-lg leading-tight font-semibold tracking-tight wrap-anywhere">
              {viewer.name}
            </p>
            <p className="wrap-anywhere text-muted-foreground">
              {account?.email ?? t(roleName(viewer.role))}
            </p>
          </div>
          {connected && (
            <div className="flex flex-wrap gap-2">
              <label className="relative inline-flex h-8 cursor-pointer items-center gap-2 rounded-full bg-card px-3 font-medium shadow-soft hover:bg-muted has-focus-visible:ring-2 has-focus-visible:ring-ring has-disabled:opacity-50">
                {pending === "photo" ? (
                  <LoaderCircle
                    className="size-4 motion-safe:animate-spin"
                    aria-hidden
                  />
                ) : (
                  <CameraIcon className="size-4" />
                )}
                {viewer.image ? t("Change photo") : t("Upload photo")}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  disabled={Boolean(pending)}
                  onChange={choose}
                />
              </label>
              {viewer.image && (
                <Button
                  variant="ghost"
                  size="sm"
                  loading={pending === "remove"}
                  disabled={Boolean(pending)}
                  onClick={() => void setImage("remove", async () => null)}
                >
                  <Trash2Icon />
                  {t("Remove")}
                </Button>
              )}
            </div>
          )}
        </div>
        {error && <FormError className="px-5 pt-3">{error}</FormError>}
        <dl className="mt-5 grid gap-x-6 gap-y-4 border-y px-5 py-4 sm:grid-cols-2 lg:grid-cols-4">
          {details.map(([term, value]) => (
            <div key={term} className="min-w-0">
              <dt className="text-xs text-muted-foreground">{term}</dt>
              <dd className="font-medium wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl>
        <RecordForm
          className="rounded-none border-0 p-5"
          key={viewer.name}
          label={t("Profile")}
          submitLabel={t("Save profile")}
          fields={[
            {
              name: "displayName",
              label: t(
                connected ? "Your name" : "Display name in this workspace"
              ),
              maxLength: 60,
              required: true,
              value: viewer.name,
            },
          ]}
          toChange={(value) => ({
            type: "preferences",
            preferences: {
              ...preferences,
              displayName: value("displayName"),
            },
          })}
        />
      </div>
    </SettingsSection>
  )
}
