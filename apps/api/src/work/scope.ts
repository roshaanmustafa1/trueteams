/** The workspace and its member ids, resolved from the caller's membership. */
export type Scope = {
  workspaceId: string
  userId: string
  memberIds: ReadonlySet<string>
  /** Owner or admin. */
  manager: boolean
  owner: boolean
}
