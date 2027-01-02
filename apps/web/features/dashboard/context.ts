import { createContext, useContext, type Context, type ReactNode } from "react"
import type { Chat } from "../messages/data"
import type { Dashboard, Change, Task, TaskFields, Workspace } from "./model"
import type { Status } from "../kanban/filters"
/** The pages on the tabs above the board. */
export const tabViews = ["Documents", "Time", "Calendar", "Deadlines"] as const
export type TabView = (typeof tabViews)[number]
/** The tab an open project is on, unless it is the task board. */
export function tabOf(view: View): TabView | undefined {
  return typeof view === "object" ? view.tab : undefined
}
/** A project's board or one of its tabs, or the board before any project. */
export function isProjectView(view: View) {
  return typeof view === "object" || view === "Kanban board"
}
/**
 * Boards, times and calendars always belong to one project, so a request for
 * them without naming one opens the given project. Documents and Deadlines
 * also have a page for the whole workspace.
 */
export function inProject(view: View, project: string | undefined): View {
  if (typeof view === "object") return view
  const tab = view === "Time" || view === "Calendar" ? view : undefined
  if (!tab && view !== "Kanban board" && view !== "Task list") return view
  return project ? { project, tab } : "Kanban board"
}
/** The parts of a task's details that can be opened directly. */
export const taskSections = [
  "description",
  "checklist",
  "files",
  "comments",
] as const
export type TaskSection = (typeof taskSections)[number]
export type Panel =
  | "search"
  | "notifications"
  | "add"
  | "customize"
  | {
      id: string
      edit?: boolean | undefined
      section?: TaskSection | undefined
    }
  | null
export type CardsRequest = { owner: string; status: Status }
export type View =
  | "Overview"
  | "Kanban board"
  | "Task list"
  | "Calendar"
  | "Timeline"
  | "Notifications"
  | "Documents"
  | "Time"
  | "Reports"
  | "QA"
  | "Team"
  | "Activity"
  | "Deadlines"
  | "Projects"
  | "Settings"
  /** One project's board, or one of the tabs above it for that project. */
  | { project: string; tab?: TabView | undefined }
/** What a message in the corner can have besides its words. */
export type NoticeOptions = {
  /** A later one with the same id takes its place. */
  id: string
  /** A picture before the words. */
  mark: ReactNode
  action: { label: string; run: () => void }
}
/** What can be done here. Never changes, so reading it renders nothing. */
type Actions = {
  switchTo: (id: string) => void
  /** Each resolves to null on success, or to a message to show inline. */
  createWorkspace: (name: string) => Promise<string | null>
  renameWorkspace: (name: string) => Promise<string | null>
  deleteWorkspace: () => Promise<string | null>
  /**
   * Resolves to null on success, or to an error message. Pass inline when the
   * caller shows that message itself; otherwise a toast is shown.
   */
  save: (change: Change, inline?: boolean) => Promise<string | null>
  /**
   * Shows a new card at once and saves it meanwhile. One that could not be
   * saved stays on the board, to try again or remove. Returns what is wrong
   * with the fields, if anything.
   */
  addCard: (fields: TaskFields) => string | null
  retryCard: (id: string) => void
  removeUnsaved: (id: string) => void
  /** Shows a short message in the corner. */
  notify: (title: string, description?: string, more?: NoticeOptions) => void
  navigate: (view: View) => void
  /** Opens that board with one person's cards of one status. */
  showCards: (request: CardsRequest) => void
  /** Opens that board with the form for a new card in its first list. */
  startCard: () => void
  open: (panel: Panel) => void
  openChat: (chat: Chat | "new" | undefined) => void
  setDock: (open: boolean) => void
}
type WorkspaceState = Actions & {
  data: Dashboard
  /**
   * Cards the server has not confirmed, newest first. Only the board shows
   * them: nothing else can use a task the server does not know.
   */
  newCards: Task[]
  workspaces: Workspace[]
  view: View
  /** Cards asked for from elsewhere; the board starts with them. */
  cards: CardsRequest | undefined
  /** The board was opened to add a card, so it starts with the form. */
  starting: boolean
  /** The project whose board is open, or was last; what the board opens at. */
  board: string | undefined
}
/** The parts of the data that seldom change, unlike tasks, activity and the timer. */
type Basics = Pick<
  Dashboard,
  "workspace" | "members" | "viewer" | "projects"
> & {
  /** Today, so that what is late is drawn again on a new day. */
  day: string
}
type ChatState = {
  /** The chat window: a conversation, the recipient picker, or closed. */
  chat: Chat | "new" | undefined
  /** Whether the messaging list in the corner is open. */
  dock: boolean
}

// Several, because a component renders for any change in a context it reads.
// Read the smallest one that will do, above all in anything drawn many times.
export const ActionsContext = createContext<Actions | null>(null)
export const BasicsContext = createContext<Basics | null>(null)
export const ChatContext = createContext<ChatState | null>(null)
export const PanelContext = createContext<Panel | undefined>(undefined)
export const WorkspaceContext = createContext<WorkspaceState | null>(null)

function useRequired<T>(context: Context<T | null>) {
  const state = useContext(context)
  if (!state) throw new Error("Missing workspace context")
  return state
}
export const useActions = () => useRequired(ActionsContext)
export const useBasics = () => useRequired(BasicsContext)
export const useChat = () => useRequired(ChatContext)
/** The open dialog, if any. */
export const usePanel = () => useContext(PanelContext) ?? null
/** All the data and the page. Renders on every change to any task. */
export const useWorkspace = () => useRequired(WorkspaceContext)
