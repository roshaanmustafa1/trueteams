import { FormError } from "@/components/ui/form-error"
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react"
import {
  AlignLeft,
  Calendar,
  CalendarClock,
  Flag,
  ListChecks,
  Paperclip,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useWorkspace } from "../dashboard/context"
import {
  localDay,
  priorities,
  projectMembers,
  type NewFile,
  type Priority,
  type Stage,
} from "../dashboard/model"
import { Avatar } from "@/components/ui/avatar"
import { ACCEPTED, readFiles } from "../tasks/files"
import { FileList, OptionList, Removable, type Option } from "./quick-add-parts"
import { dayChoices, dayLabel } from "./quick-dates"
import { DatePill, PriorityPill } from "./card-pills"
import { useTranslation } from "react-i18next"

/** What "/" can add to the new card. */
const commands = [
  ["start", "Start date", CalendarClock],
  ["due", "Due date", Calendar],
  ["priority", "Priority", Flag],
  ["description", "Description", AlignLeft],
  ["checklist", "Checklist", ListChecks],
  ["file", "Image or document", Paperclip],
] as const
/** Details with an editor of their own under the card, one open at a time. */
type Section = "description" | "checklist" | "files"
/** Details chosen from a list under the title, without leaving it. */
type Listed = "start" | "due" | "priority"
const isListed = (key: string): key is Listed =>
  ["start", "due", "priority"].includes(key)

/** The "@..." or "/..." being typed just before the cursor. */
function triggerAt(text: string, cursor: number) {
  const match = /(^|\s)([@/])([^\s@/]*)$/.exec(text.slice(0, cursor))
  if (!match) return null
  const query = match[3]!.toLowerCase()
  return { sign: match[2]!, query, from: cursor - query.length - 1, to: cursor }
}

/** Glows twice around the form that just opened, so the eye finds it. */
function glow(box: Element) {
  const color = "color-mix(in srgb, var(--primary) 55%, transparent)"
  const off = { outline: "0 solid transparent" }
  // The list clips what is further than its 6px of padding.
  const on = { outline: "5px solid " + color }
  // One steady glow for people who asked for less motion.
  if (matchMedia("(prefers-reduced-motion: reduce)").matches)
    return box.animate([on, on], { duration: 1500 })
  return box.animate([off, on, off], {
    // The form is clipped while it slides open.
    delay: 400,
    duration: 700,
    iterations: 2,
    easing: "ease-in-out",
  })
}

/**
 * A title is all a new card needs. Typing "@" assigns people and "/" adds
 * details, all from the keyboard: the cursor stays in the title. It stays
 * open so several cards can be added in a row. Details show up where the
 * finished card has them.
 */
export function QuickAdd({
  stage,
  project,
  owner,
  close,
  onDirty,
  onSaved,
}: {
  stage: Stage
  /** The open project. */
  project: string
  /** The member whose cards are showing; empty assigns the viewer. */
  owner: string
  close: () => void
  onDirty: () => void
  onSaved: () => void
}) {
  const { t } = useTranslation()
  const { data, addCard } = useWorkspace()
  const [title, setTitle] = useState("")
  const [cursor, setCursor] = useState(0)
  const [highlight, setHighlight] = useState(0)
  const [dismissed, setDismissed] = useState(false)
  const [assignees, setAssignees] = useState<string[]>([])
  const [section, setSection] = useState<Section | null>(null)
  const [start, setStart] = useState("")
  const [due, setDue] = useState("")
  const [priority, setPriority] = useState<Priority | "">("")
  // The detail being chosen, and where its typed value starts in the title.
  const [asking, setAsking] = useState<{ key: Listed; from: number } | null>(
    null
  )
  const [description, setDescription] = useState("")
  const [checklist, setChecklist] = useState<string[]>([])
  const [item, setItem] = useState("")
  const [files, setFiles] = useState<NewFile[]>([])
  const picker = useRef<HTMLInputElement>(null)
  const [error, setError] = useState("")
  const input = useRef<HTMLTextAreaElement>(null)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const mark = box.current && glow(box.current)
    return () => mark?.cancel()
  }, [])

  const target = data.projects.find((p) => p.id === project && !p.archived)
  const people = projectMembers(data, project)

  const today = localDay()
  // Whichever date was left alone gives way to the one that was chosen.
  const first = start || (due && due < today ? due : today)
  const last = due || (first > today ? first : today)
  const trigger = dismissed || asking ? null : triggerAt(title, cursor)
  // What has been typed to narrow or name the detail being chosen.
  const typed = asking ? title.slice(asking.from, cursor) : ""
  const query = typed.trim().toLowerCase()
  const options: Option[] = asking
    ? asking.key === "priority"
      ? priorities
          .filter((p) => p.toLowerCase().startsWith(query))
          .map((p) => ({
            key: p,
            label: p,
            icon: <Flag className="size-4" aria-hidden />,
          }))
      : dayChoices(query, today).map(({ day, label }) => ({
          key: day,
          label,
          hint: label === dayLabel(day) ? "" : dayLabel(day),
          icon: <Calendar className="size-4" aria-hidden />,
        }))
    : !trigger
      ? []
      : trigger.sign === "@"
        ? people
            .filter(
              (m) =>
                !assignees.includes(m.id) &&
                m.name.toLowerCase().includes(trigger.query)
            )
            .map((m) => ({
              key: m.id,
              label: m.name,
              icon: <Avatar member={m} className="size-6 text-[0.625rem]" />,
            }))
        : commands
            .filter(([, label]) => label.toLowerCase().includes(trigger.query))
            .map(([key, label, Icon]) => ({
              key,
              label,
              icon: <Icon className="size-4" aria-hidden />,
            }))
  const current = Math.min(highlight, options.length - 1)

  /** Returns to the title, with the cursor where the user left off. */
  function backToTitle(at?: number) {
    requestAnimationFrame(() => {
      input.current?.focus()
      if (at !== undefined) input.current?.setSelectionRange(at, at)
    })
  }

  /** Takes the typed value back out of the title and closes its list. */
  function stopAsking() {
    if (!asking) return
    const end = Math.max(cursor, asking.from)
    setTitle(title.slice(0, asking.from) + title.slice(end))
    setCursor(asking.from)
    setAsking(null)
    setHighlight(0)
    backToTitle(asking.from)
  }

  function choose(key: string) {
    if (asking) {
      if (asking.key === "start") setStart(key)
      else if (asking.key === "due") setDue(key)
      else setPriority(priorities.find((p) => p === key) ?? "")
      onDirty()
      return stopAsking()
    }
    if (!trigger) return
    const next = title.slice(0, trigger.from) + title.slice(trigger.to)
    setTitle(next)
    setCursor(trigger.from)
    setHighlight(0)
    onDirty()
    if (trigger.sign === "@") {
      setAssignees([...assignees, key])
      return backToTitle(trigger.from)
    }
    if (isListed(key)) {
      setAsking({ key, from: trigger.from })
      return backToTitle(trigger.from)
    }
    if (key === "file") {
      // Opened here, while the key or click still counts as the user's.
      picker.current?.click()
      return backToTitle(trigger.from)
    }
    if (key === "description" || key === "checklist") openSection(key)
  }

  /** Adds the checklist item being typed. */
  function keepItem() {
    if (item.trim()) setChecklist([...checklist, item.trim()])
    setItem("")
  }

  /** Its editor takes the cursor until the user is done with it. */
  function openSection(key: Section) {
    keepItem()
    setSection(key)
    requestAnimationFrame(() =>
      document.getElementById("new-card-" + key)?.focus()
    )
  }
  /** What was written stays on the card; only its editor goes away. */
  function closeSection() {
    if (!section) return
    keepItem()
    setSection(null)
  }
  const toggleSection = (key: Section) =>
    section === key ? closeSection() : openSection(key)
  // On click, not on blur: closing as the mouse goes down would move whatever
  // is being pressed.
  useEffect(() => {
    if (!section) return
    function outside({ target }: MouseEvent) {
      // Something just removed, such as a checklist item, was inside.
      if (!(target instanceof Element) || !target.isConnected) return
      if (!target.closest("#new-card-section, [data-opens-section]"))
        closeSection()
    }
    document.addEventListener("click", outside)
    return () => document.removeEventListener("click", outside)
  })

  function keys(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing) return
    if (asking || options.length) {
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
      if (step) {
        event.preventDefault()
        if (options.length)
          setHighlight((current + step + options.length) % options.length)
      } else if (event.key === "Enter" || event.key === "Tab") {
        // Also with nothing to pick, so a half-typed value is not submitted.
        event.preventDefault()
        if (options.length) choose(options[current]!.key)
      } else if (event.key === "Escape") {
        event.preventDefault()
        event.stopPropagation()
        if (asking) stopAsking()
        else setDismissed(true)
      }
      return
    }
    if (event.key === "Escape") close()
    if (event.key === "Enter") {
      event.preventDefault()
      submit()
    }
  }

  function submit(event?: FormEvent) {
    event?.preventDefault()
    // A value still being typed is not part of the title.
    const name = (
      asking ? title.slice(0, asking.from) + title.slice(cursor) : title
    ).trim()
    if (!name || !target) return
    const [lead = owner || data.viewer.id, ...helpers] = assignees
    const problem = addCard({
      title: name,
      stage,
      project: target.id,
      owner: lead,
      helpers,
      start: first,
      due: last,
      dueDefaulted: !due,
      priority: priority || "Medium",
      labels: [],
      description: description.trim() && description,
      checklist: item.trim() ? [...checklist, item.trim()] : checklist,
      files,
    })
    setError(problem ?? "")
    // The card is on the board already; the form is free for the next one.
    if (!problem) {
      setTitle("")
      setAssignees([])
      setSection(null)
      setStart("")
      setDue("")
      setPriority("")
      setAsking(null)
      setDescription("")
      setChecklist([])
      setItem("")
      setFiles([])
      onSaved()
    }
    // After the reset is on screen: focusing the title closes the open editor.
    backToTitle()
  }

  /** Opens the list for a detail that is already on the card. */
  function change(key: Listed) {
    setAsking({ key, from: asking ? asking.from : cursor })
    setHighlight(0)
    backToTitle(cursor)
  }

  const chosen = data.members.filter((m) => assignees.includes(m.id))
  const items = checklist.length + Number(Boolean(item.trim()))
  const heads = priority || start || due
  const described = Boolean(description.trim())
  const feet = described || items > 0 || files.length > 0 || chosen.length > 0
  async function attach(input: HTMLInputElement) {
    if (!input.files?.length) return
    setError("")
    try {
      const ready = await readFiles(input.files)
      setFiles((old) => [...old, ...ready].slice(0, 10))
      onDirty()
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : t("Could not read it.")
      )
    }
    input.value = ""
    backToTitle()
  }

  // Placed like the same icons at the foot of a card.
  const fact =
    "-mx-1 flex h-6 cursor-pointer items-center gap-1 rounded-md px-1 hover:bg-muted hover:text-primary focus-visible:outline-ring touch:h-8"
  return (
    <form id="new-card" onSubmit={submit} className="space-y-2">
      <div
        ref={box}
        className="space-y-1.5 rounded-card border border-transparent bg-task p-2.5 shadow-even focus-within:border-primary focus-within:ring-3 focus-within:ring-ring/35"
      >
        {heads && (
          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
            {priority && (
              <Removable
                name={t("Priority")}
                onRemove={() => {
                  setPriority("")
                  backToTitle()
                }}
              >
                <button
                  type="button"
                  className="cursor-pointer rounded-full focus-visible:outline-ring"
                  onClick={() => change("priority")}
                >
                  <PriorityPill priority={priority} />
                </button>
              </Removable>
            )}
            {(start || due) && (
              <Removable
                name={t("Start date") + ", " + t("Due date")}
                onRemove={() => {
                  setStart("")
                  setDue("")
                  backToTitle()
                }}
              >
                <DatePill start={first} due={last} onPick={change} />
              </Removable>
            )}
          </div>
        )}
        <textarea
          ref={input}
          autoFocus
          rows={1}
          maxLength={120}
          aria-label={t("Title of the new card in {{stage}}", {
            stage: t(stage),
          })}
          aria-controls={options.length ? "new-card-options" : undefined}
          aria-activedescendant={
            options.length ? "option-" + options[current]!.key : undefined
          }
          placeholder={t("Enter a title, @ to assign, / for more")}
          className={cn(
            "block field-sizing-content w-full resize-none bg-transparent text-base leading-snug font-medium outline-none placeholder:font-normal sm:text-[0.8125rem]",
            !heads && !feet && "min-h-10"
          )}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value.replace(/\n/g, " "))
            setCursor(event.target.selectionStart)
            setDismissed(false)
            setHighlight(0)
            if (asking && event.target.selectionStart < asking.from)
              setAsking(null)
            onDirty()
          }}
          onSelect={(event) => {
            const at = event.currentTarget.selectionStart
            setCursor(at)
            if (asking && at < asking.from) setAsking(null)
          }}
          onFocus={closeSection}
          onKeyDown={keys}
        />
        {feet && (
          <div className="flex min-h-6 flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] text-muted-foreground">
            {described && (
              <button
                type="button"
                aria-label={t("Description")}
                title={t("Description")}
                className={fact}
                data-opens-section
                aria-expanded={section === "description"}
                onClick={() => toggleSection("description")}
              >
                <AlignLeft className="size-3.5" aria-hidden />
              </button>
            )}
            {items > 0 && (
              <button
                type="button"
                title={t("Checklist")}
                className={fact}
                data-opens-section
                aria-expanded={section === "checklist"}
                onClick={() => toggleSection("checklist")}
              >
                <ListChecks className="size-3.5" aria-hidden />
                <span className="sr-only">{t("Checklist")} </span>0/{items}
              </button>
            )}
            {files.length > 0 && (
              <button
                type="button"
                aria-label={t("fileCount", { count: files.length })}
                title={t("Files")}
                className={fact}
                data-opens-section
                aria-expanded={section === "files"}
                onClick={() => toggleSection("files")}
              >
                <Paperclip className="size-3.5" aria-hidden />
                {files.length}
              </button>
            )}
            <span className="ms-auto flex -space-x-1.5">
              {chosen.map((person) => (
                <Removable
                  key={person.id}
                  name={person.name}
                  className="rounded-full ring-2 ring-task"
                  onRemove={() => {
                    setAssignees(assignees.filter((id) => id !== person.id))
                    backToTitle()
                  }}
                >
                  <Avatar
                    member={person}
                    className="size-6 text-[10px] touch:size-7"
                  />
                  <span className="sr-only">{person.name}</span>
                </Removable>
              ))}
            </span>
          </div>
        )}
        {(trigger || asking) && (
          <div data-opens-section className="border-t pt-1">
            {asking && (
              <p className="px-2 py-1 text-xs text-muted-foreground">
                {commands.find(([key]) => key === asking.key)?.[1]}
                {(asking.key === "due" || asking.key === "start") &&
                  t(": pick one, or type 28 dec, fri, +3")}
              </p>
            )}
            <OptionList
              label={
                asking
                  ? commands.find(([key]) => key === asking.key)?.[1]
                  : trigger?.sign === "@"
                    ? t("Members")
                    : t("Card details")
              }
              options={options}
              current={current}
              onHighlight={setHighlight}
              onChoose={choose}
            />
            {(asking?.key === "due" || asking?.key === "start") && (
              // For the mouse: the keyboard never needs to leave the title.
              <Input
                type="date"
                tabIndex={-1}
                aria-label={t("Pick on the calendar")}
                className="mt-1 h-8 w-full text-xs"
                onChange={(event) => {
                  if (event.target.value) choose(event.target.value)
                }}
              />
            )}
          </div>
        )}
      </div>
      <input
        ref={picker}
        type="file"
        data-opens-section
        multiple
        accept={ACCEPTED}
        aria-label={t("Attach an image or document")}
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => void attach(event.currentTarget)}
      />
      {section && (
        <div
          id="new-card-section"
          className="space-y-1 rounded-card border border-transparent bg-task p-2.5 text-xs shadow-even"
        >
          {section === "description" && (
            <>
              <label
                htmlFor="new-card-description"
                className="font-medium text-muted-foreground"
              >
                {t("Description")}
              </label>
              <Textarea
                id="new-card-description"
                maxLength={10000}
                className="rounded-sm font-normal"
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value)
                  onDirty()
                }}
                onKeyDown={(e) => {
                  const done =
                    e.key === "Escape" ||
                    (e.key === "Enter" && (e.ctrlKey || e.metaKey))
                  if (!done) return
                  e.preventDefault()
                  backToTitle()
                }}
              />
              <p className="text-muted-foreground">
                {t("Ctrl+Enter returns to the title")}
              </p>
            </>
          )}
          {section === "checklist" && (
            <>
              <label
                htmlFor="new-card-checklist"
                className="font-medium text-muted-foreground"
              >
                {t("Checklist")}
              </label>
              {checklist.map((entry, index) => (
                <p key={index} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 wrap-anywhere">{entry}</span>
                  <button
                    type="button"
                    aria-label={t("Remove {{name}}", { name: entry })}
                    className="cursor-pointer focus-visible:outline-ring"
                    onClick={() => {
                      setChecklist(checklist.filter((_, i) => i !== index))
                      document.getElementById("new-card-checklist")?.focus()
                    }}
                  >
                    <X className="size-3" aria-hidden />
                  </button>
                </p>
              ))}
              <Input
                id="new-card-checklist"
                className="h-8 w-full font-normal sm:text-xs"
                maxLength={120}
                placeholder={t("Type an item, Enter. Enter again to finish")}
                value={item}
                onChange={(e) => {
                  setItem(e.target.value)
                  onDirty()
                }}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing) return
                  if (e.key !== "Enter" && e.key !== "Escape") return
                  e.preventDefault()
                  // Going back to the title keeps the item being typed.
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey))
                    return backToTitle()
                  if (e.key === "Enter" && item.trim()) return keepItem()
                  setItem("")
                  backToTitle()
                }}
              />
              <p className="text-muted-foreground">
                {t("Ctrl+Enter returns to the title")}
              </p>
            </>
          )}
          {section === "files" && (
            <div
              id="new-card-files"
              tabIndex={-1}
              className="outline-none"
              onKeyDown={(e) => {
                if (e.key === "Escape") backToTitle()
              }}
            >
              <FileList
                files={files}
                onChange={(next) => {
                  setFiles(next)
                  if (!next.length) backToTitle()
                }}
              />
            </div>
          )}
        </div>
      )}
      {error && <FormError className="text-xs">{error}</FormError>}
      <div className="flex items-center gap-1">
        <Button type="submit" size="sm" disabled={!title.trim()}>
          {t("Add card")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("Attach an image or document")}
          title={t("Attach an image or document")}
          onClick={() => picker.current?.click()}
        >
          <Paperclip />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="ms-auto"
          aria-label={t("Close")}
          // An open detail editor closes together with the form, not before it.
          data-opens-section
          onClick={close}
        >
          <X />
        </Button>
      </div>
    </form>
  )
}
