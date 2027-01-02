import { FormError } from "@/components/ui/form-error"
import { Trash2Icon } from "@/components/icons/hover-icons"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "../dashboard/context"
import type { Task } from "../dashboard/model"
import { canManage } from "../dashboard/modules"
import { useConfirm } from "@/components/ui/confirm"
import { deleteTaskQuestion } from "./confirm-delete"
import { useTaskAction } from "./use-task-action"

export function TaskDelete({ task }: { task: Task }) {
  const { t } = useTranslation()
  const { data, open } = useWorkspace()
  const { commit, pending, error } = useTaskAction()
  const [confirm, confirmDialog] = useConfirm()
  async function remove() {
    if (await confirm(deleteTaskQuestion(task.title)))
      commit({ type: "delete-task", id: task.id }, () => open(null))
  }
  if (!canManage(data.viewer.role)) return null
  return (
    // Beside the other actions, pushed to the far end.
    <div className="ms-auto space-y-2">
      <Button
        variant="destructive"
        size="sm"
        disabled={pending}
        onClick={() => void remove()}
      >
        <Trash2Icon />
        {t("Delete task")}
      </Button>
      {error && <FormError className="text-xs">{error}</FormError>}
      {confirmDialog}
    </div>
  )
}
