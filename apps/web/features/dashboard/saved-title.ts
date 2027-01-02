import type { Change } from "./model"

/**
 * What to say once a change is saved, in English. Nothing for changes that are
 * plain to see where they were made, like a moved card or a ticked item.
 */
export function savedTitle(change: Change): string | undefined {
  switch (change.type) {
    case "create-project":
      return "Project created"
    case "archive-project":
      return change.archived ? "Project archived" : "Project restored"
    case "delete-project":
      return "Project deleted"
    case "remove":
      return change.collection === "invitations"
        ? "Invitation revoked"
        : "Deleted"
    case "delete-list":
    case "delete-task":
      return "Deleted"
    case "edit-project":
    case "rename-list":
    case "schedule":
    case "layout":
    case "preferences":
    case "save-document":
    case "save-time":
    case "save-issue":
    case "save-test":
      return "Changes saved"
    default:
      return undefined
  }
}
