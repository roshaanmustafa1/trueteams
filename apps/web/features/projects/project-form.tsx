import { FormError } from "@/components/ui/form-error"
import { panel } from "@/components/ui/panel"
import { cn } from "@/lib/utils"
import { Avatar } from "@/components/ui/avatar"
import { Check } from "lucide-react"
import { useState, type ChangeEvent, type FormEvent } from "react"
import {
  FolderIcon,
  ImagePlusIcon,
  Trash2Icon,
} from "@/components/icons/hover-icons"
import { thumbnail } from "@/lib/webp"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useWorkspace } from "../dashboard/context"
import { DESCRIPTION_LIMIT, NAME_LIMIT } from "../dashboard/data/projects"
import { accents, type Project } from "../dashboard/model"
import { ProjectMark } from "./project-mark"
import { useTranslation } from "react-i18next"

export const accentNames = { success: "Green", info: "Blue", warning: "Amber" }

export function ProjectForm({
  project,
  close,
}: {
  project?: Project
  close: () => void
}) {
  const { t } = useTranslation()
  const { data, save } = useWorkspace()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const [image, setImage] = useState(project?.image ?? null)
  const [accent, setAccent] = useState(project?.accent ?? "info")
  const [reading, setReading] = useState(false)
  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    setReading(true)
    setError("")
    try {
      setImage(await thumbnail(file))
    } catch (reason) {
      setError(
        t(
          reason instanceof Error
            ? reason.message
            : "This file could not be read as a picture."
        )
      )
    }
    setReading(false)
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || reading) return
    const form = new FormData(event.currentTarget)
    const fields = {
      name: String(form.get("name") ?? ""),
      description: String(form.get("description") ?? ""),
      accent,
      image,
      members: form.getAll("members").map(String),
    }
    setPending(true)
    setError("")
    const message = await save(
      project
        ? { type: "edit-project", id: project.id, fields }
        : { type: "create-project", fields },
      true
    )
    if (message) {
      setError(message)
      setPending(false)
    } else close()
  }
  return (
    <form
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !pending) close()
      }}
      aria-label={
        project ? t("Edit {{name}}", { name: project.name }) : t("New project")
      }
      className={cn(
        panel,
        "grid gap-3 p-4 text-sm font-medium motion-safe:animate-in motion-safe:duration-400 motion-safe:fade-in"
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        <ProjectMark
          project={{ accent, image }}
          className="size-16 rounded-full"
        >
          <FolderIcon className="size-7" />
        </ProjectMark>
        <div className="grid gap-1.5">
          {t("Project picture")}
          <div className="flex flex-wrap gap-2">
            <label className="relative inline-flex h-8 cursor-pointer items-center gap-2 rounded-full bg-card px-3 shadow-soft hover:bg-muted has-focus-visible:ring-2 has-focus-visible:ring-ring has-disabled:opacity-50">
              <ImagePlusIcon className="size-4" />
              {t(image ? "Change picture" : "Add picture")}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                disabled={pending || reading}
                onChange={choose}
              />
            </label>
            {image && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={pending || reading}
                onClick={() => setImage(null)}
              >
                <Trash2Icon />
                {t("Remove")}
              </Button>
            )}
          </div>
        </div>
      </div>
      <label className="grid gap-1.5">
        {t("Project name")}
        <Input
          name="name"
          autoFocus
          required
          maxLength={NAME_LIMIT}
          defaultValue={project?.name}
        />
      </label>
      <label className="grid gap-1.5">
        {t("Description")}
        <Textarea
          name="description"
          maxLength={DESCRIPTION_LIMIT}
          defaultValue={project?.description}
        />
      </label>
      <label className="grid gap-1.5">
        {t("Color")}
        <Select
          name="accent"
          value={accent}
          onChange={(event) =>
            setAccent(accents.find((a) => a === event.target.value) ?? "info")
          }
        >
          {accents.map((name) => (
            <option key={name} value={name}>
              {t(accentNames[name])}
            </option>
          ))}
        </Select>
      </label>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-1.5">{t("Team members")}</legend>
        {data.members.map((member) => (
          // A checkbox that looks like a pill, round like everything around it.
          <label
            key={member.id}
            className="group/member relative inline-flex h-9 max-w-full cursor-pointer items-center gap-2 rounded-full bg-muted ps-1 pe-3 font-normal has-checked:bg-button has-checked:text-button-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-card motion-safe:transition-colors"
          >
            <input
              type="checkbox"
              name="members"
              value={member.id}
              defaultChecked={project?.members?.includes(member.id)}
              className="sr-only"
            />
            <Avatar member={member} className="size-7 text-[0.6875rem]" />
            <span className="truncate">{member.name}</span>
            <Check
              aria-hidden
              className="hidden size-3.5 shrink-0 group-has-checked/member:block"
            />
          </label>
        ))}
      </fieldset>
      {error && <FormError>{error}</FormError>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" loading={pending} disabled={reading}>
          {project ? t("Save project") : t("Create project")}
        </Button>
        <Button
          type="button"
          size="sm"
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
