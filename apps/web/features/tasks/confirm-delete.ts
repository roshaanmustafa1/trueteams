import type { ConfirmRequest } from "@/components/ui/confirm"
import { translate } from "@/lib/i18n"

/** Says what goes with the task, since it cannot be brought back. */
export const deleteTaskQuestion = (name: string): ConfirmRequest => ({
  title: translate(
    'Delete "{{name}}" for everyone? Its comments, files, checklist and logged time are deleted too. This cannot be undone.',
    { name }
  ),
  action: translate("Delete"),
})
