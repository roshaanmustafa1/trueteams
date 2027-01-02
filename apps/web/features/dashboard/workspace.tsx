"use client"
import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  useSyncExternalStore,
  Suspense,
} from "react"
import { useSearchParams } from "next/navigation"
import { useToast } from "@/components/ui/toast"
import { SessionSplash, WorkspaceSkeleton } from "./skeletons"
import { Button } from "@/components/ui/button"
import type { Chat } from "../messages/data"
import { pollVisible } from "../messages/poll-visible"
import { savedTitle } from "./saved-title"
import { useStable } from "@/hooks/use-stable"
import { keepSame } from "@/lib/keep-same"
import {
  ActionsContext,
  BasicsContext,
  ChatContext,
  inProject,
  PanelContext,
  tabViews,
  WorkspaceContext,
  type CardsRequest,
  type NoticeOptions,
  type View,
} from "./context"
import {
  changeTask,
  isSameCard,
  withMoves,
  type Move,
  type NewCard,
} from "./data/task-fields"
import { localDay } from "./model"
import type {
  Dashboard,
  DashboardProvider,
  Change,
  SavedChange,
  Task,
  TaskFields,
  Workspace as WorkspaceInfo,
} from "./model"
import { dashboardProvider } from "./data/provider"
import { ApiRequestError, connected } from "../api/client"
import { FirstWorkspace } from "./first-workspace"
import { saveErrorMessage } from "./data/errors"
import { canonicalize, panelFromParams, showPanel, showView } from "./routing"
import { AppShell } from "./layout/app-shell"
import { DashboardContent } from "./dashboard-content"
import { Panels } from "./panels/panels"
import { useTranslation } from "react-i18next"
import { useWatchdog } from "@/hooks/use-watchdog"
import { stillWaiting, withoutSaved } from "@/lib/still-waiting"

// The board's outline is only promised once there is a session to load it for.
const Waiting = connected ? SessionSplash : WorkspaceSkeleton

export function WorkspaceApp() {
  return (
    <Suspense fallback={<Waiting />}>
      <WorkspaceRoute />
    </Suspense>
  )
}

const lastKey = (workspace: string) => "trueteams:project:" + workspace
/** How often to ask whether teammates did something. */
const NEWS_MS = 30_000
/** Long enough to read who wrote what and to press the button. */
const NEWS_SHOWN_MS = 8000

const switchTo = (id: string) => showView(id, "Kanban board")

const sections = [
  "Overview",
  "Kanban board",
  "Task list",
  "Calendar",
  "Timeline",
  "Notifications",
  "Documents",
  "Time",
  "Reports",
  "QA",
  "Team",
  "Activity",
  "Deadlines",
  "Projects",
  "Settings",
] as const

// Made once, so a change here renders only what reads the changed context.
const page = (
  <AppShell>
    <DashboardContent />
  </AppShell>
)
const panels = <Panels />

// Survives the workspace remount, so a switch also counts as a view change.
let lastView = ""

function WorkspaceRoute() {
  const { t: tr } = useTranslation()
  const params = useSearchParams()
  // Saved workspaces exist only in the browser, so the server and the first
  // client render both show the loading state.
  const inBrowser = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
  const [workspaces, setWorkspaces] = useState(() =>
    typeof window === "undefined" ? [] : dashboardProvider.listWorkspaces()
  )
  const [status, setStatus] = useState<"connecting" | "ready" | "failed">(
    connected ? "connecting" : "ready"
  )
  const refresh = useCallback(
    () =>
      setWorkspaces((now) => keepSame(now, dashboardProvider.listWorkspaces())),
    []
  )
  const stuck = useCallback(() => setStatus("failed"), [])
  useWatchdog(status === "connecting", stuck)
  useEffect(() => {
    if (!dashboardProvider.connect) return
    dashboardProvider
      .connect()
      .then(() => {
        refresh()
        setStatus("ready")
      })
      .catch((error) => {
        if (error instanceof ApiRequestError && error.status === 401)
          location.replace("/sign-in")
        else setStatus("failed")
      })
  }, [refresh])
  const workspace =
    workspaces.find((w) => w.id === params.get("workspace")) ?? workspaces[0]
  if (status === "failed")
    return (
      <main className="space-y-4 p-10">
        <p role="alert">{tr("Could not reach the server.")}</p>
        <Button onClick={() => location.reload()}>{tr("Retry")}</Button>
      </main>
    )
  if (!inBrowser || status === "connecting") return <Waiting />
  if (!workspace)
    return connected ? (
      <FirstWorkspace
        create={async (name) => {
          const created = await dashboardProvider.createWorkspace(name)
          refresh()
          showView(created.id, "Kanban board")
        }}
      />
    ) : (
      <WorkspaceSkeleton />
    )
  return (
    <Workspace
      key={workspace.id}
      id={workspace.id}
      provider={dashboardProvider}
      workspaces={workspaces}
      refresh={refresh}
    />
  )
}

function Workspace({
  id,
  provider,
  workspaces,
  refresh,
}: {
  id: string
  provider: DashboardProvider
  workspaces: WorkspaceInfo[]
  refresh: () => void
}) {
  const { t: tr } = useTranslation()
  const [data, setData] = useState<Dashboard>()
  // What the server last said, and the moves it has not answered yet.
  const known = useRef<Dashboard>(undefined)
  const moving = useRef<Move[]>([])
  // New cards the server has not listed yet, oldest first.
  const fresh = useRef<NewCard[]>([])
  const [newCards, setNewCards] = useState<NewCard[]>([])
  const adding = useRef(Promise.resolve())
  /** Shows what the server said, with what is still being saved on top. */
  const showKnown = useCallback((next = known.current) => {
    if (!next) return
    known.current = next
    fresh.current = stillWaiting(fresh.current, next.tasks, isSameCard)
    setNewCards(fresh.current)
    const shown = withMoves(next, moving.current)
    setData((now) => keepSame(now, shown))
  }, [])
  const [day, setDay] = useState(localDay)
  const [error, setError] = useState(false)
  const [chat, setChat] = useState<Chat | "new">()
  const [dock, setDock] = useState(false)
  const [cards, setCards] = useState<CardsRequest>()
  const [starting, setStarting] = useState(false)
  const params = useSearchParams()
  const panel = useMemo(() => panelFromParams(params), [params])
  const project = data?.projects.find((p) => p.id === params.get("project"))
  // The project last open here is where the board opens next time.
  const [last, setLast] = useState(() => localStorage.getItem(lastKey(id)))
  if (project && project.id !== last) setLast(project.id)
  useEffect(() => {
    if (last) localStorage.setItem(lastKey(id), last)
  }, [id, last])
  const active = data?.projects.filter((p) => !p.archived) ?? []
  const home = (project ?? active.find((p) => p.id === last) ?? active[0])?.id
  const projectId = project?.id
  const viewParam = params.get("view")
  const view: View = useMemo(
    () =>
      projectId
        ? {
            project: projectId,
            tab: tabViews.find((name) => name === viewParam),
          }
        : inProject(
            sections.find((s) => s === viewParam) ?? "Kanban board",
            home
          ),
    [projectId, viewParam, home]
  )
  const toast = useToast()
  const stuck = useCallback(() => setError(true), [])
  useWatchdog(!data && !error, stuck)
  useEffect(() => {
    let active = true
    let shown = false
    function load() {
      refresh()
      setDay(localDay())
      provider
        .load(id)
        .then((result) => {
          shown = true
          if (active) showKnown(result)
        })
        .catch((reason) => {
          if (reason instanceof ApiRequestError && reason.status === 401)
            location.replace("/sign-in")
          else if (active && shown)
            // What is on screen still stands; only the refresh failed.
            toast.add({
              id: "refresh",
              title: tr("Could not refresh"),
              description: tr("You are seeing the last data that was loaded."),
            })
          else if (active) setError(true)
        })
    }
    load()
    const unsubscribe = provider.subscribe(id, load)
    // Everything is loaded again only if the newest is not known here yet.
    let asked: string | undefined
    const stopNews =
      provider.newest &&
      pollVisible(
        NEWS_MS,
        async () => provider.newest?.(id),
        (newest) => {
          if (!newest || !known.current || newest === asked) return
          asked = newest
          if (!known.current.activity.some((a) => a.id === newest)) load()
        }
      )
    return () => {
      active = false
      unsubscribe()
      stopNews?.()
    }
    // The toast manager and tr change identity without a reason to reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, provider, refresh])
  const viewName =
    typeof view === "string"
      ? view
      : [project?.name, view.tab && tr(view.tab)].filter(Boolean).join(" · ")
  const workspaceName = data?.workspace.name
  const panelId = typeof panel === "string" ? panel : panel?.id
  const editing = typeof panel === "object" && Boolean(panel?.edit)
  useEffect(() => {
    if (workspaceName) canonicalize(id, view, panel)
    // The names of the view and panel identify them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, workspaceName, viewName, panelId, editing, params])
  useEffect(() => {
    if (!workspaceName) return
    document.title = tr(viewName) + " · " + workspaceName + " | TrueTeams"
    const next = id + "/" + viewName
    const changed = lastView !== "" && lastView !== next
    lastView = next
    if (!changed) return
    // Runs after a closing dialog or drawer has restored its own focus.
    const timer = setTimeout(() => {
      const main = document.getElementById("main-content")
      // A page that opened with the cursor in a field keeps it there.
      if (main?.querySelector("input:focus, textarea:focus")) return
      main?.focus({ preventScroll: true })
    }, 100)
    return () => clearTimeout(timer)
  }, [id, viewName, workspaceName, tr])
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !panel) {
        e.preventDefault()
        showPanel("search")
      }
    }
    window.addEventListener("keydown", shortcut)
    return () => window.removeEventListener("keydown", shortcut)
  }, [panel])
  const notify = useStable(
    (title: string, description?: string, more?: NoticeOptions) => {
      toast.add({
        title,
        ...(description && { description }),
        ...(more && {
          id: more.id,
          timeout: NEWS_SHOWN_MS,
          data: { mark: more.mark },
          actionProps: {
            children: more.action.label,
            onClick: () => {
              toast.close(more.id)
              more.action.run()
            },
          },
        }),
      })
    }
  )
  const navigate = useStable((next: View) => {
    // Coming back later shows the whole board again.
    setCards(undefined)
    setStarting(false)
    showView(id, inProject(next, home))
  })
  const startCard = useStable(() => {
    navigate("Kanban board")
    setStarting(true)
  })
  const showCards = useStable((request: CardsRequest) => {
    showView(id, inProject("Kanban board", home))
    // A new object each time, so asking twice applies it twice.
    setCards({ ...request })
    setStarting(false)
  })
  const save = useStable(async (change: Change, inline = false) => {
    // Moves show at once; waiting for the server makes a dropped card jump back.
    const move = change.type === "move" ? change : undefined
    if (move) {
      moving.current = [...moving.current, move]
      setData((now) => now && withMoves(now, [move]))
    }
    /** Another move may still be on its way; it stays where it was dropped. */
    function settled() {
      moving.current = moving.current.filter((other) => other !== move)
    }
    function receive({ data: next, warning }: SavedChange) {
      if (next) showKnown(next)
      else if (move && known.current)
        known.current = withMoves(known.current, [move])
      if (warning)
        toast.add({ title: tr("Change saved"), description: tr(warning) })
    }
    try {
      const saved = await provider.update(id, change)
      settled()
      receive(saved)
      const title = savedTitle(change)
      // A warning already says that it was saved.
      if (title && !saved.warning) notify(tr(title))
      // Starting a timer means work began, so a waiting card moves along.
      if (
        change.type === "start-timer" &&
        saved.data?.tasks.find((t) => t.id === change.task)?.stage === "To do"
      )
        await provider
          .update(id, { type: "move", id: change.task, stage: "In progress" })
          .then(receive, () =>
            receive({
              warning: "The timer is running, but the card could not be moved.",
            })
          )
      return null
    } catch (reason) {
      settled()
      if (move) showKnown()
      const message = saveErrorMessage(reason)
      if (!inline)
        toast.add({
          title: tr("Could not save changes"),
          description: message,
        })
      return message
    }
  })
  function setFresh(cards: NewCard[]) {
    fresh.current = cards
    setNewCards(cards)
  }
  const mark = (cardId: string, unsaved: NonNullable<Task["unsaved"]>) =>
    setFresh(
      fresh.current.map((card) =>
        card.task.id === cardId
          ? { ...card, task: { ...card.task, unsaved } }
          : card
      )
    )
  /** One after another, so that they keep the order they were added in. */
  function sendCard({ task, fields }: NewCard) {
    adding.current = adding.current.then(async () => {
      try {
        const { data: next, warning } = await provider.update(id, {
          type: "create",
          fields,
        })
        // Without an answer to show it from, it waits for the next refresh.
        if (next) {
          const card = fresh.current.find((c) => c.task.id === task.id)
          if (card)
            fresh.current = withoutSaved(
              fresh.current,
              card,
              next.tasks,
              isSameCard
            )
          showKnown(next)
        }
        if (warning)
          toast.add({ title: tr("Change saved"), description: tr(warning) })
      } catch (reason) {
        const problem = saveErrorMessage(reason)
        // The board may not be on screen any more.
        if (fresh.current.some((card) => card.task.id === task.id))
          toast.add({
            title: tr("Could not add the card"),
            description: task.title,
          })
        mark(task.id, { problem })
      }
    })
  }
  const addCard = useStable((fields: TaskFields) => {
    if (!known.current) return saveErrorMessage(undefined)
    try {
      const { task } = changeTask(known.current, { type: "create", fields })
      const card: NewCard = {
        task: { ...task, unsaved: "saving" },
        fields,
        before: new Set(known.current.tasks.map((t) => t.id)),
      }
      setFresh([...fresh.current, card])
      sendCard(card)
      return null
    } catch (reason) {
      return saveErrorMessage(reason)
    }
  })
  const retryCard = useStable((cardId: string) => {
    const card = fresh.current.find((c) => c.task.id === cardId)
    if (!card) return
    mark(cardId, "saving")
    sendCard(card)
  })
  const removeUnsaved = useStable((cardId: string) =>
    setFresh(fresh.current.filter((card) => card.task.id !== cardId))
  )
  async function manage(title: string, action: () => Promise<void>) {
    try {
      await action()
      notify(tr(title))
      return null
    } catch (reason) {
      return saveErrorMessage(reason)
    }
  }
  const createWorkspace = useStable((name: string) =>
    manage("Workspace created", async () => {
      const created = await provider.createWorkspace(name)
      refresh()
      switchTo(created.id)
    })
  )
  const renameWorkspace = useStable((name: string) =>
    manage("Changes saved", async () => {
      await provider.renameWorkspace(id, name)
      refresh()
      const workspace = provider.listWorkspaces().find((w) => w.id === id)
      if (workspace && known.current) showKnown({ ...known.current, workspace })
    })
  )
  const deleteWorkspace = useStable(() =>
    manage("Workspace deleted", async () => {
      await provider.deleteWorkspace(id)
      const next = provider.listWorkspaces()[0]
      if (next) switchTo(next.id)
      refresh()
    })
  )
  const actions = useMemo(
    () => ({
      switchTo,
      createWorkspace,
      renameWorkspace,
      deleteWorkspace,
      save,
      addCard,
      retryCard,
      removeUnsaved,
      notify,
      navigate,
      showCards,
      startCard,
      open: showPanel,
      openChat: setChat,
      setDock,
    }),
    [
      createWorkspace,
      renameWorkspace,
      deleteWorkspace,
      save,
      addCard,
      retryCard,
      removeUnsaved,
      notify,
      navigate,
      showCards,
      startCard,
    ]
  )
  const state = useMemo(
    () =>
      data && {
        ...actions,
        data,
        newCards: newCards.map((card) => card.task).reverse(),
        workspaces,
        view,
        cards,
        starting,
        board: home,
        day,
      },
    [actions, data, newCards, workspaces, view, cards, starting, home, day]
  )
  const { workspace, members, viewer, projects } = data ?? {}
  const basics = useMemo(
    () =>
      workspace && members && viewer && projects
        ? { workspace, members, viewer, projects, day }
        : null,
    [workspace, members, viewer, projects, day]
  )
  const chats = useMemo(() => ({ chat, dock }), [chat, dock])
  if (error && !data)
    return (
      <main className="space-y-4 p-10">
        <p role="alert">
          {connected
            ? tr(
                "Unable to load this workspace. Check your connection and retry."
              )
            : tr(
                "Unable to load the demo. The data saved in this browser could not be read. Retry, or reset this workspace to the sample data."
              )}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => location.reload()}>{tr("Retry")}</Button>
          {!connected && (
            <Button
              variant="outline"
              onClick={() => provider.reset(id).then(() => location.reload())}
            >
              {tr("Reset demo data")}
            </Button>
          )}
          {workspaces
            .filter((w) => w.id !== id)
            .map((w) => (
              <Button key={w.id} variant="ghost" onClick={() => switchTo(w.id)}>
                {tr("Open")} {w.name}
              </Button>
            ))}
        </div>
      </main>
    )
  if (!data || !state || !basics) return <WorkspaceSkeleton />
  return (
    <ActionsContext value={actions}>
      <BasicsContext value={basics}>
        <WorkspaceContext value={state}>
          <PanelContext value={panel}>
            <ChatContext value={chats}>
              <p role="status" className="sr-only">
                {tr(viewName)} · {data.workspace.name}
              </p>
              {page}
              {panels}
            </ChatContext>
          </PanelContext>
        </WorkspaceContext>
      </BasicsContext>
    </ActionsContext>
  )
}
