import { useConfirm } from "@/components/ui/confirm"
import { FormError } from "@/components/ui/form-error"
import {
  DownloadIcon,
  PaperclipIcon,
  Trash2Icon,
} from "@/components/icons/hover-icons"
import { useState } from "react"
import { Button, buttonVariants } from "@/components/ui/button"
import { FileRow } from "@/components/ui/file-row"
import { cn } from "@/lib/utils"
import { connected } from "../api/client"
import { useWorkspace } from "../dashboard/context"
import type { Task, TaskFile } from "../dashboard/model"
import { ACCEPTED, readFiles, requestTaskFile } from "./files"
import { useTaskAction } from "./use-task-action"
import { useTranslation } from "react-i18next"

export function TaskFiles({
  task,
  readOnly = false,
}: {
  task: Task
  readOnly?: boolean
}) {
  const { t } = useTranslation()
  const { data } = useWorkspace()
  const { commit, pending, error } = useTaskAction()
  const [problem, setProblem] = useState("")
  const [confirm, confirmDialog] = useConfirm()
  const files = task.attachments ?? []

  async function add(input: HTMLInputElement) {
    const chosen = input.files
    if (!chosen?.length) return
    setProblem("")
    try {
      const ready = await readFiles(chosen)
      commit({ type: "attach", id: task.id, files: ready })
    } catch (reason) {
      setProblem(
        reason instanceof Error ? reason.message : t("Could not read it.")
      )
    }
    // Lets the same file be chosen again.
    input.value = ""
  }

  async function download(file: TaskFile) {
    setProblem("")
    try {
      const url =
        file.url ??
        URL.createObjectURL(
          await requestTaskFile(data.workspace.id, task.id, file.id)
        )
      const link = document.createElement("a")
      link.href = url
      link.download = file.name
      link.click()
      if (connected) setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setProblem(t("Could not download {{name}}.", { name: file.name }))
    }
  }

  return (
    <section className="space-y-3" aria-labelledby="files-heading">
      <div className="flex items-center justify-between gap-2">
        <h3 id="files-heading" className="text-sm font-semibold">
          {t("Files")}
        </h3>
        {!readOnly && (
          <label
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "focus-within:ring-2 focus-within:ring-ring",
              pending && "pointer-events-none opacity-50"
            )}
          >
            <PaperclipIcon />
            {t("Add file")}
            <input
              type="file"
              multiple
              accept={ACCEPTED}
              className="sr-only"
              disabled={pending}
              onChange={(event) => void add(event.currentTarget)}
            />
          </label>
        )}
      </div>
      {files.length > 0 ? (
        <ul className="space-y-1.5">
          {files.map((file) => {
            return (
              <li key={file.id}>
                <FileRow file={file}>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={t("Download {{name}}", { name: file.name })}
                    onClick={() => void download(file)}
                  >
                    <DownloadIcon />
                  </Button>
                  {!readOnly && (
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={t("Remove {{name}}", { name: file.name })}
                      disabled={pending}
                      onClick={async () => {
                        const yes = await confirm({
                          title: t('Delete "{{name}}"?', { name: file.name }),
                          action: t("Delete"),
                        })
                        if (yes)
                          commit({
                            type: "detach",
                            id: task.id,
                            attachment: file.id,
                          })
                      }}
                    >
                      <Trash2Icon />
                    </Button>
                  )}
                </FileRow>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          {readOnly ? t("No files.") : t("Images and documents up to 2 MB.")}
        </p>
      )}
      {(problem || error) && <FormError>{problem || error}</FormError>}
      {confirmDialog}
    </section>
  )
}
