"use client"

import {
  Activity,
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Bell,
  BellOff,
  Bold,
  Bug,
  Camera,
  ChartColumn,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleCheck,
  CircleHelp,
  Columns2,
  CreditCard,
  Download,
  Ellipsis,
  FileText,
  FileUp,
  Folder,
  FolderKanban,
  Globe,
  Image as Picture,
  ImagePlus,
  Italic,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  List,
  ListFilter,
  ListOrdered,
  LogOut,
  MailOpen,
  Maximize2,
  Megaphone,
  Menu,
  MessageSquare,
  Minimize2,
  Monitor,
  Moon,
  PanelsTopLeft,
  Paperclip,
  Pencil,
  Plus,
  Search,
  SendHorizontal,
  Settings,
  Settings2,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Smile,
  SquarePen,
  Star,
  Sun,
  Trash2,
  UserPlus,
  Users,
  X,
  type LucideIcon,
} from "lucide-react"
import { useEffect, useRef, useState, type ComponentType } from "react"
import type { AnimatedIconProps } from "./animated/create-animated-icon"
import { createIconHub } from "./animated/icon-state"

/** What an icon belongs to. Outside of these it has nothing to react to. */
const CONTROL = "button, a, label, summary, [role^=menuitem]"

export type HoverIcon = ComponentType<{ className?: string }>

/**
 * A Lucide icon that moves while the button, link or menu item around it is
 * hovered or has keyboard focus. The moving version, and the animation code with it, is
 * loaded the first time; until then, and with reduced motion, it is the plain
 * icon.
 */
function hoverIcon(
  Plain: LucideIcon,
  load: () => Promise<{ default: ComponentType<AnimatedIconProps> }>
): HoverIcon {
  return function HoverIcon({ className }: { className?: string }) {
    const plain = useRef<SVGSVGElement>(null)
    const [hub] = useState(createIconHub)
    const [Moving, setMoving] = useState<ComponentType<AnimatedIconProps>>()
    useEffect(() => {
      const control = plain.current?.closest(CONTROL)
      if (!control) return
      const listening = new AbortController()
      const { signal } = listening
      let hovered = false
      let focused = false
      let asked = false
      function update() {
        const still = matchMedia("(prefers-reduced-motion: reduce)").matches
        const active = !still && (hovered || focused)
        hub.emit(active ? "active" : "rest")
        if (!active || asked) return
        asked = true
        load().then(
          (loaded) => {
            if (!signal.aborted) setMoving(() => loaded.default)
          },
          // Offline, or replaced by a newer deploy: the plain icon stays.
          () => {
            asked = false
          }
        )
      }
      const on = (type: string, run: (event: Event) => void) =>
        control.addEventListener(
          type,
          (event) => {
            run(event)
            update()
          },
          { signal }
        )
      on("pointerenter", (event) => {
        // A finger does not hover.
        hovered = (event as PointerEvent).pointerType !== "touch"
      })
      on("pointerleave", () => {
        hovered = false
      })
      on("focusin", (event) => {
        // In a label it is the field that has the focus.
        focused = (event.target as Element).matches(":focus-visible")
      })
      on("focusout", () => {
        focused = false
      })
      return () => listening.abort()
    }, [hub])
    return Moving ? (
      <Moving hub={hub} className={className} />
    ) : (
      <Plain ref={plain} className={className} aria-hidden />
    )
  }
}

// Marked pure, so that a page only gets the icons it uses.
export const ActivityIcon = /* @__PURE__ */ hoverIcon(
  Activity,
  () => import("./animated/activity")
)
export const ArchiveIcon = /* @__PURE__ */ hoverIcon(
  Archive,
  () => import("./animated/archive")
)
export const ArchiveRestoreIcon = /* @__PURE__ */ hoverIcon(
  ArchiveRestore,
  () => import("./animated/archive-arrow-up")
)
export const ArrowDownIcon = /* @__PURE__ */ hoverIcon(
  ArrowDown,
  () => import("./animated/arrow-down")
)
export const ArrowRightIcon = /* @__PURE__ */ hoverIcon(
  ArrowRight,
  () => import("./animated/arrow-right")
)
export const ArrowUpIcon = /* @__PURE__ */ hoverIcon(
  ArrowUp,
  () => import("./animated/arrow-up")
)
export const ArrowUpRightIcon = /* @__PURE__ */ hoverIcon(
  ArrowUpRight,
  () => import("./animated/arrow-up-right")
)
export const BellIcon = /* @__PURE__ */ hoverIcon(
  Bell,
  () => import("./animated/bell")
)
export const BellOffIcon = /* @__PURE__ */ hoverIcon(
  BellOff,
  () => import("./animated/bell-off")
)
export const BoldIcon = /* @__PURE__ */ hoverIcon(
  Bold,
  () => import("./animated/letter-b")
)
export const BugIcon = /* @__PURE__ */ hoverIcon(
  Bug,
  () => import("./animated/bug")
)
export const CameraIcon = /* @__PURE__ */ hoverIcon(
  Camera,
  () => import("./animated/camera")
)
export const ChartColumnIcon = /* @__PURE__ */ hoverIcon(
  ChartColumn,
  () => import("./animated/chart-column")
)
export const ChevronDownIcon = /* @__PURE__ */ hoverIcon(
  ChevronDown,
  () => import("./animated/chevron-down")
)
export const ChevronLeftIcon = /* @__PURE__ */ hoverIcon(
  ChevronLeft,
  () => import("./animated/chevron-left")
)
export const ChevronRightIcon = /* @__PURE__ */ hoverIcon(
  ChevronRight,
  () => import("./animated/chevron-right")
)
export const CircleIcon = /* @__PURE__ */ hoverIcon(
  Circle,
  () => import("./animated/circle")
)
export const CircleCheckIcon = /* @__PURE__ */ hoverIcon(
  CircleCheck,
  () => import("./animated/circle-check")
)
export const CircleHelpIcon = /* @__PURE__ */ hoverIcon(
  CircleHelp,
  () => import("./animated/circle-question-mark")
)
export const ColumnsIcon = /* @__PURE__ */ hoverIcon(
  Columns2,
  () => import("./animated/columns-2")
)
export const CreditCardIcon = /* @__PURE__ */ hoverIcon(
  CreditCard,
  () => import("./animated/credit-card")
)
export const DownloadIcon = /* @__PURE__ */ hoverIcon(
  Download,
  () => import("./animated/download")
)
export const EllipsisIcon = /* @__PURE__ */ hoverIcon(
  Ellipsis,
  () => import("./animated/ellipsis")
)
export const FileTextIcon = /* @__PURE__ */ hoverIcon(
  FileText,
  () => import("./animated/file-text")
)
export const FileUpIcon = /* @__PURE__ */ hoverIcon(
  FileUp,
  () => import("./animated/file-up")
)
export const FolderIcon = /* @__PURE__ */ hoverIcon(
  Folder,
  () => import("./animated/folder")
)
export const FolderKanbanIcon = /* @__PURE__ */ hoverIcon(
  FolderKanban,
  () => import("./animated/folder-kanban")
)
export const GlobeIcon = /* @__PURE__ */ hoverIcon(
  Globe,
  () => import("./animated/globe")
)
export const ImageIcon = /* @__PURE__ */ hoverIcon(
  Picture,
  () => import("./animated/image")
)
export const ImagePlusIcon = /* @__PURE__ */ hoverIcon(
  ImagePlus,
  () => import("./animated/image-plus")
)
export const ItalicIcon = /* @__PURE__ */ hoverIcon(
  Italic,
  () => import("./animated/italic")
)
export const LayersIcon = /* @__PURE__ */ hoverIcon(
  Layers,
  () => import("./animated/layers")
)
export const LayoutDashboardIcon = /* @__PURE__ */ hoverIcon(
  LayoutDashboard,
  () => import("./animated/layout-dashboard")
)
export const LayoutGridIcon = /* @__PURE__ */ hoverIcon(
  LayoutGrid,
  () => import("./animated/layout-grid")
)
export const ListIcon = /* @__PURE__ */ hoverIcon(
  List,
  () => import("./animated/list")
)
export const ListFilterIcon = /* @__PURE__ */ hoverIcon(
  ListFilter,
  () => import("./animated/list-filter")
)
export const ListOrderedIcon = /* @__PURE__ */ hoverIcon(
  ListOrdered,
  () => import("./animated/list-ordered")
)
export const LogOutIcon = /* @__PURE__ */ hoverIcon(
  LogOut,
  () => import("./animated/log-out")
)
export const MailOpenIcon = /* @__PURE__ */ hoverIcon(
  MailOpen,
  () => import("./animated/mail-open")
)
export const Maximize2Icon = /* @__PURE__ */ hoverIcon(
  Maximize2,
  () => import("./animated/maximize-2")
)
export const MegaphoneIcon = /* @__PURE__ */ hoverIcon(
  Megaphone,
  () => import("./animated/megaphone")
)
export const MenuIcon = /* @__PURE__ */ hoverIcon(
  Menu,
  () => import("./animated/menu")
)
export const MessageSquareIcon = /* @__PURE__ */ hoverIcon(
  MessageSquare,
  () => import("./animated/message-square")
)
export const Minimize2Icon = /* @__PURE__ */ hoverIcon(
  Minimize2,
  () => import("./animated/minimize-2")
)
export const MonitorIcon = /* @__PURE__ */ hoverIcon(
  Monitor,
  () => import("./animated/monitor")
)
export const MoonIcon = /* @__PURE__ */ hoverIcon(
  Moon,
  () => import("./animated/moon")
)
export const PanelsTopLeftIcon = /* @__PURE__ */ hoverIcon(
  PanelsTopLeft,
  () => import("./animated/panels-top-left")
)
export const PaperclipIcon = /* @__PURE__ */ hoverIcon(
  Paperclip,
  () => import("./animated/paperclip")
)
export const PencilIcon = /* @__PURE__ */ hoverIcon(
  Pencil,
  () => import("./animated/pencil")
)
export const PlusIcon = /* @__PURE__ */ hoverIcon(
  Plus,
  () => import("./animated/plus")
)
export const SearchIcon = /* @__PURE__ */ hoverIcon(
  Search,
  () => import("./animated/search")
)
export const SendHorizontalIcon = /* @__PURE__ */ hoverIcon(
  SendHorizontal,
  () => import("./animated/send-horizontal")
)
export const SettingsIcon = /* @__PURE__ */ hoverIcon(
  Settings,
  () => import("./animated/settings")
)
export const Settings2Icon = /* @__PURE__ */ hoverIcon(
  Settings2,
  () => import("./animated/settings-2")
)
export const Share2Icon = /* @__PURE__ */ hoverIcon(
  Share2,
  () => import("./animated/share-2")
)
export const ShieldCheckIcon = /* @__PURE__ */ hoverIcon(
  ShieldCheck,
  () => import("./animated/shield-check")
)
export const SlidersHorizontalIcon = /* @__PURE__ */ hoverIcon(
  SlidersHorizontal,
  () => import("./animated/sliders-horizontal")
)
export const SmartphoneIcon = /* @__PURE__ */ hoverIcon(
  Smartphone,
  () => import("./animated/smartphone")
)
export const SmileIcon = /* @__PURE__ */ hoverIcon(
  Smile,
  () => import("./animated/face-slightly-smiling")
)
export const SquarePenIcon = /* @__PURE__ */ hoverIcon(
  SquarePen,
  () => import("./animated/square-pen")
)
export const StarIcon = /* @__PURE__ */ hoverIcon(
  Star,
  () => import("./animated/star")
)
export const SunIcon = /* @__PURE__ */ hoverIcon(
  Sun,
  () => import("./animated/sun")
)
export const Trash2Icon = /* @__PURE__ */ hoverIcon(
  Trash2,
  () => import("./animated/trash")
)
export const UserPlusIcon = /* @__PURE__ */ hoverIcon(
  UserPlus,
  () => import("./animated/user-plus")
)
export const UsersIcon = /* @__PURE__ */ hoverIcon(
  Users,
  () => import("./animated/users")
)
export const XIcon = /* @__PURE__ */ hoverIcon(X, () => import("./animated/x"))
