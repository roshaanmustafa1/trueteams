"use client"
import {
  useState,
  useEffect,
  useCallback,
  useSyncExternalStore,
  Suspense,
} from "react"
import { useSearchParams } from "next/navigation"
import { useToast } from "@/components/ui/toast"
import { SessionSplash, WorkspaceSkeleton } from "./skeletons"
import { Button } from "@/components/ui/button"
import type { Chat } from "../messages/data"
import { WorkspaceContext, type CardsRequest, type View } from "./context"
import { changeTask } from "./data/task-fields"
import type {
  Dashboard,
  DashboardProvider,
  Change,
  SavedChange,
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

// The board's outline is only promised once there is a session to load it for.
const Waiting = connected ? SessionSplash : WorkspaceSkeleton

export function WorkspaceApp() {
  return (
    <Suspense fallback={<Waiting />}>
      <WorkspaceRoute />
    </Suspense>
  )
}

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
    () => setWorkspaces(dashboardProvider.listWorkspaces()),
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
      switchTo={(id) => showView(id, "Kanban board")}
    />
  )
}
function Workspace({
  id,
  provider,
  workspaces,
  refresh,
  switchTo,
}: {
  id: string
  provider: DashboardProvider
  workspaces: WorkspaceInfo[]
  refresh: () => void
  switchTo: (id: string) => void
}) {
  const { t: tr } = useTranslation()
  const [data, setData] = useState<Dashboard>()
  const [error, setError] = useState(false)
  const [chat, setChat] = useState<Chat | "new">()
  const [dock, setDock] = useState(false)
  const [cards, setCards] = useState<CardsRequest>()
  const params = useSearchParams()
  const panel = panelFromParams(params)
  const project = data?.projects.find((p) => p.id === params.get("project"))
  const sections = [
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
  const view: View = project
    ? { project: project.id }
    : (sections.find((s) => s === params.get("view")) ?? "Kanban board")
  const toast = useToast()
  const stuck = useCallback(() => setError(true), [])
  useWatchdog(!data && !error, stuck)
  useEffect(() => {
    let active = true
    let shown = false
    function load() {
      refresh()
      provider
        .load(id)
        .then((result) => {
          shown = true
          if (active) setData(result)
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
    return () => {
      active = false
      unsubscribe()
    }
    // The toast manager and tr change identity without a reason to reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, provider, refresh])
  const viewName = typeof view === "string" ? view : (project?.name ?? "")
  const workspaceName = data?.workspace.name
  const panelId = typeof panel === "string" ? panel : panel?.id
  const editing = typeof panel === "object" && Boolean(panel?.edit)
  useEffect(() => {
    if (workspaceName) canonicalize(id, view, panel)
    // view and panel are rebuilt each render; their names identify them.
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
    const timer = setTimeout(
      () =>
        document.getElementById("main-content")?.focus({ preventScroll: true }),
      100
    )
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
  async function save(change: Change, inline = false) {
    // Moves show at once; waiting for the server makes a dropped card jump back.
    const before = data
    let moved: Dashboard | undefined
    if (change.type === "move" && before) {
      try {
        moved = { ...before, tasks: changeTask(before, change).tasks }
        setData(moved)
      } catch {
        // The provider reports the problem below.
      }
    }
    function receive({ data: next, warning }: SavedChange) {
      if (next) setData(next)
      if (warning)
        toast.add({ title: tr("Change saved"), description: tr(warning) })
    }
    try {
      const saved = await provider.update(id, change)
      receive(saved)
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
      // Unless something newer has been loaded meanwhile.
      if (moved) setData((now) => (now === moved ? before : now))
      const message = saveErrorMessage(reason)
      if (!inline)
        toast.add({ title: "Could not save changes", description: message })
      return message
    }
  }
  async function manage(action: () => Promise<void>) {
    try {
      await action()
      return null
    } catch (reason) {
      return saveErrorMessage(reason)
    }
  }
  const createWorkspace = (name: string) =>
    manage(async () => {
      const created = await provider.createWorkspace(name)
      refresh()
      switchTo(created.id)
    })
  const renameWorkspace = (name: string) =>
    manage(async () => {
      await provider.renameWorkspace(id, name)
      refresh()
      const workspace = provider.listWorkspaces().find((w) => w.id === id)
      if (workspace) setData((now) => now && { ...now, workspace })
    })
  const deleteWorkspace = () =>
    manage(async () => {
      await provider.deleteWorkspace(id)
      const next = provider.listWorkspaces()[0]
      if (next) switchTo(next.id)
      refresh()
    })
  function navigate(next: View) {
    // Coming back later shows the whole board again.
    setCards(undefined)
    showView(id, next)
  }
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
  if (!data) return <WorkspaceSkeleton />
  return (
    <WorkspaceContext.Provider
      value={{
        data,
        workspaces,
        switchTo,
        createWorkspace,
        renameWorkspace,
        deleteWorkspace,
        save,
        view,
        navigate,
        cards,
        showCards: (request) => {
          showView(id, "Kanban board")
          // A new object each time, so asking twice applies it twice.
          setCards({ ...request })
        },
        panel,
        open: showPanel,
        chat,
        openChat: setChat,
        dock,
        setDock,
      }}
    >
      <p role="status" className="sr-only">
        {viewName} · {data.workspace.name}
      </p>
      <AppShell>
        <DashboardContent />
      </AppShell>
      <Panels />
    </WorkspaceContext.Provider>
  )
}
