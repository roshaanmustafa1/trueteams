import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { useBasics, useWorkspace, type View } from "../context"
import { countsOf } from "./counts"
import { shellOf } from "./shell-data"
import { useSeen } from "./use-seen"

type Shell = ReturnType<typeof shellOf> & {
  /** The number on each page's icon in the sidebar. */
  counts: ReturnType<typeof countsOf>
  navigate: (view: View) => void
}
const ShellContext = createContext<Shell | null>(null)

/**
 * What the header and sidebar need, and nothing else. Reading the whole
 * workspace there would render them again on every change to any card.
 */
export function useShell() {
  const shell = useContext(ShellContext)
  if (!shell) throw new Error("Missing shell context")
  return shell
}

export function ShellProvider({ children }: { children: ReactNode }) {
  const { data, board, view, navigate } = useWorkspace()
  const { day } = useBasics()
  const seen = useSeen(data, view)
  const latest = useMemo(
    () => ({
      ...shellOf(data, board),
      counts: countsOf(data, board, seen, day),
    }),
    [data, board, seen, day]
  )
  // Each save brings new data; the old value stays while it reads the same.
  const [kept, setKept] = useState(latest)
  if (kept !== latest && JSON.stringify(kept) !== JSON.stringify(latest))
    setKept(latest)
  const value = useMemo(() => ({ ...kept, navigate }), [kept, navigate])
  return <ShellContext value={value}>{children}</ShellContext>
}
