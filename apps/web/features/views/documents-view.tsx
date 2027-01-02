import { Reveal } from "@/components/ui/reveal"
import { useState } from "react"
import { ChevronDownIcon, PlusIcon } from "@/components/icons/hover-icons"
import { Button } from "@/components/ui/button"
import { SearchInput } from "@/components/ui/search-input"
import { Select } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import type { Note } from "../dashboard/modules"
import { Card } from "@/components/ui/card"
import { Empty } from "@/components/ui/empty"
import { useConfirm } from "@/components/ui/confirm"
import { TaskTime } from "../tasks/task-discussion"
import { RecordForm } from "./record-form"
import { useTranslation } from "react-i18next"

export function DocumentsView({
  only,
}: {
  /** Shows one project's documents. */
  only?: string | undefined
}) {
  const { t } = useTranslation()
  const { data, save } = useWorkspace()
  const [query, setQuery] = useState("")
  const [project, setProject] = useState(only ?? "")
  const [selected, setSelected] = useState("")
  // "": not editing; "new": a new document; otherwise the edited id.
  const [editing, setEditing] = useState("")
  const needle = query.trim().toLowerCase()
  const documents = data.documents.filter(
    (d) =>
      (!project || d.project === project) &&
      (d.title + " " + d.body).toLowerCase().includes(needle)
  )
  const [confirm, confirmDialog] = useConfirm()
  const projectName = (id: string) =>
    data.projects.find((p) => p.id === id)?.name ?? t("Workspace")
  function form(document?: Note) {
    return (
      <RecordForm
        key={document?.id ?? "new"}
        label={document ? t("Edit document") : t("New document")}
        submitLabel={t("Save document")}
        cancel={() => setEditing("")}
        done={() => setEditing("")}
        fields={[
          {
            name: "title",
            label: "Title",
            required: true,
            maxLength: 120,
            value: document?.title,
          },
          {
            name: "project",
            label: "Project",
            type: "select",
            value: document?.project ?? project,
            options: [
              { value: "", label: t("Whole workspace") },
              ...data.projects.map((p) => ({ value: p.id, label: p.name })),
            ],
          },
          {
            name: "body",
            label: "Text",
            type: "textarea",
            maxLength: 20000,
            value: document?.body,
          },
        ]}
        version={document?.version}
        toChange={(value, version) => ({
          type: "save-document",
          ...(document ? { id: document.id, version } : {}),
          fields: {
            title: value("title"),
            body: value("body"),
            project: value("project"),
          },
        })}
      />
    )
  }
  async function remove(document: Note) {
    const yes = await confirm({
      title: t('Delete the document "{{name}}"?', { name: document.title }),
      action: t("Delete"),
    })
    if (!yes) return
    void save({ type: "remove", collection: "documents", id: document.id })
    setSelected("")
  }
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => setEditing("new")}>
          <PlusIcon />
          {t("New document")}
        </Button>
        <SearchInput
          label={t("Search documents")}
          value={query}
          onChange={setQuery}
          className="min-w-44 flex-1"
        />
        {!only && (
          <Select
            aria-label={t("Project")}
            value={project}
            onChange={(e) => setProject(e.target.value)}
          >
            <option value="">{t("All documents")}</option>
            {data.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        )}
      </div>
      <Reveal open={editing === "new"}>{form()}</Reveal>
      <Card title={t("Documents")}>
        <ul className="stagger">
          {documents.map((document) => (
            <li key={document.id} className="border-t py-3 text-sm">
              <button
                className="flex w-full cursor-pointer items-center gap-2 text-start font-medium wrap-anywhere hover:text-primary"
                aria-expanded={selected === document.id}
                onClick={() => {
                  setSelected(selected === document.id ? "" : document.id)
                  setEditing("")
                }}
              >
                <span className="min-w-0 flex-1">{document.title}</span>
                <ChevronDownIcon
                  className={cn(
                    "size-4 shrink-0 opacity-60 motion-safe:transition-transform",
                    selected === document.id && "rotate-180"
                  )}
                />
              </button>
              <p className="text-xs text-muted-foreground">
                {projectName(document.project)} {t("· Updated")}{" "}
                <TaskTime time={document.updated} />
              </p>
              {/* Opens in place, so it is in view in a long list too. */}
              {selected === document.id &&
                (editing === document.id ? (
                  <div className="pt-3">{form(document)}</div>
                ) : (
                  <div className="space-y-3 pt-3">
                    <p className="leading-6 wrap-anywhere whitespace-pre-wrap">
                      {document.body || t("This document is empty.")}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditing(document.id)}
                      >
                        {t("Edit")}
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => void remove(document)}
                      >
                        {t("Delete")}
                      </Button>
                    </div>
                  </div>
                ))}
            </li>
          ))}
        </ul>
        {!documents.length && (
          <Empty>
            {data.documents.length
              ? t("No documents match.")
              : t("No documents yet.")}
          </Empty>
        )}
      </Card>
      {confirmDialog}
    </>
  )
}
