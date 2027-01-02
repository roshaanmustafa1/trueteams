import { FileRow } from "@/components/ui/file-row"
import { FormError } from "@/components/ui/form-error"
import {
  ImageIcon,
  PaperclipIcon,
  SendHorizontalIcon,
  SmileIcon,
  XIcon,
} from "@/components/icons/hover-icons"
import { Check, Pencil } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { fileFits } from "@/lib/files"
import { cn } from "@/lib/utils"
import type { Message } from "./data"
import { iconButton } from "./styles"

const emojis = [..."😀😂😊😍😎🤔😅😢😡👍👎👏🙏💪🔥🎉✅❌💚👀🚀💡📌⏰"]

/**
 * The message box with its file, emoji and send controls. A sent message is
 * edited here too; what was being written waits until that is done.
 */
export function MessageComposer({
  name,
  stale,
  onType,
  onSend,
  editing,
  onEdit,
  onEditEnd,
}: {
  /** Who the message is for. */
  name: string
  /** The messages shown may be out of date. */
  stale: boolean
  onType: (text: string) => void
  /** Shows the message in the chat, which also reports how sending went. */
  onSend: (body: string, file?: File) => void
  /** The sent message that is being changed. */
  editing: Message | undefined
  /** Resolves to null once saved, or to what went wrong. */
  onEdit: (id: string, text: string) => Promise<string | null>
  onEditEnd: (id: string) => void
}) {
  const { t } = useTranslation()
  const [file, setFile] = useState<File>()
  const [draft, setDraft] = useState("")
  const [picking, setPicking] = useState(false)
  const [problem, setProblem] = useState("")
  const box = useRef<HTMLTextAreaElement>(null)

  const [change, setChange] = useState({ id: "", text: "" })
  const [saving, setSaving] = useState("")
  const [unsaved, setUnsaved] = useState({ id: "", problem: "" })
  const editingId = editing?.id
  // Another message than before: start from its words.
  if (editing && change.id !== editing.id) {
    setChange({ id: editing.id, text: editing.body })
    setUnsaved({ id: "", problem: "" })
    setPicking(false)
  }
  const text = editing ? change.text : draft
  const pending = editing !== undefined && saving === editing.id
  const trouble = editing
    ? unsaved.id === editing.id && unsaved.problem
    : problem
  useEffect(() => {
    const field = box.current
    if (!editingId || !field) return
    field.focus()
    // The cursor starts behind the last word.
    field.setSelectionRange(field.value.length, field.value.length)
  }, [editingId])

  function type(text: string) {
    if (editing) return setChange({ id: editing.id, text })
    onType(text)
    setDraft(text)
  }

  function endEdit(id: string) {
    onEditEnd(id)
    // Editing the same message again starts from its words, not from these.
    setChange((now) => (now.id === id ? { id: "", text: "" } : now))
    setPicking(false)
    box.current?.focus()
  }

  async function save({ id, body: before }: Message) {
    const body = text.trim()
    if (!body || pending) return
    if (body === before) return endEdit(id)
    setSaving(id)
    setUnsaved({ id: "", problem: "" })
    const problem = await onEdit(id, body)
    setSaving((now) => (now === id ? "" : now))
    if (problem === null) endEdit(id)
    else setUnsaved({ id, problem })
  }

  function send() {
    if (editing) return void save(editing)
    const body = draft.trim()
    if (!body && !file) return
    setProblem("")
    onSend(body, file)
    type("")
    setFile(undefined)
  }

  function attach(input: HTMLInputElement) {
    const picked = input.files?.[0]
    // Lets the same file be chosen again.
    input.value = ""
    if (!picked) return
    if (!fileFits(picked)) {
      setProblem(t("Attach a file of up to 2 MB."))
      return
    }
    setProblem("")
    setFile(picked)
    box.current?.focus()
  }

  return (
    <form
      className="shrink-0 p-3 pt-1"
      onSubmit={(event) => {
        event.preventDefault()
        send()
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !editing) return
        // Ends the editing, not the chat around it.
        event.stopPropagation()
        if (!pending) endEdit(editing.id)
      }}
    >
      {(trouble || stale) && (
        <FormError className="px-1 pb-1.5 text-xs">
          {trouble || t("New messages could not be loaded. Retrying.")}
        </FormError>
      )}
      <div className="rounded-xl border border-input transition-colors has-[textarea:focus]:border-ring has-[textarea:focus]:ring-2 has-[textarea:focus]:ring-ring/30">
        {editing && (
          <div className="flex items-center gap-2 border-b py-1 ps-3 pe-1.5 text-xs">
            <Pencil className="size-3.5 shrink-0 text-primary" aria-hidden />
            <span className="shrink-0 font-semibold">{t("Edit message")}</span>
            <span className="min-w-0 flex-1 truncate text-muted-foreground">
              {editing.body}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={t("Cancel")}
              title={t("Cancel")}
              disabled={pending}
              onClick={() => endEdit(editing.id)}
            >
              <XIcon />
            </Button>
          </div>
        )}
        <textarea
          ref={box}
          autoFocus
          aria-label={
            editing ? t("Edit message") : t("Message {{name}}", { name: name })
          }
          placeholder={t("Write a message…")}
          rows={2}
          maxLength={4000}
          value={text}
          readOnly={pending}
          className="block field-sizing-content max-h-32 w-full resize-none bg-transparent px-3 pt-2.5 pb-1 text-sm outline-none"
          onChange={(event) => type(event.target.value)}
          onKeyDown={(event) => {
            // Shift+Enter adds a line; Enter while composing picks a word.
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault()
              send()
            }
          }}
        />
        {file && !editing && (
          <FileRow
            file={file}
            nested
            className="mx-2 mb-1"
            onRemove={() => setFile(undefined)}
          />
        )}
        {picking && (
          <div className="grid grid-cols-8 gap-0.5 border-t p-2">
            {emojis.map((emoji) => (
              <button
                key={emoji}
                type="button"
                className="cursor-pointer rounded-xs p-1 text-lg hover:bg-muted focus-visible:outline-ring"
                onClick={() => {
                  if (editing) type(text + emoji)
                  else setDraft(text + emoji)
                  setPicking(false)
                  box.current?.focus()
                }}
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-center gap-0.5 p-1.5">
          {/* The file of a sent message stays as it is. */}
          {!editing &&
            (
              [
                ["Add a photo or GIF", "image/*", ImageIcon],
                ["Attach a file", undefined, PaperclipIcon],
              ] as const
            ).map(([label, accept, Icon]) => (
              <label
                key={label}
                title={t(label)}
                className={cn(iconButton, "focus-within:outline-2")}
              >
                <Icon className="size-4.5" aria-hidden />
                <input
                  type="file"
                  accept={accept}
                  aria-label={t(label)}
                  className="sr-only"
                  onChange={(event) => attach(event.currentTarget)}
                />
              </label>
            ))}
          <button
            type="button"
            aria-label={t("Add emoji")}
            aria-expanded={picking}
            className={iconButton}
            onClick={() => setPicking(!picking)}
          >
            <SmileIcon className="size-4.5" />
          </button>
          <Button
            type="submit"
            size="sm"
            aria-label={t(editing ? "Save" : "Send")}
            title={t(editing ? "Save" : "Send")}
            loading={pending}
            className="ms-auto size-8 rounded-full p-0"
            disabled={!text.trim() && (Boolean(editing) || !file)}
          >
            {editing ? (
              // The button shows its own sign while it saves.
              !pending && <Check className="size-4" aria-hidden />
            ) : (
              <SendHorizontalIcon className="size-4" />
            )}
          </Button>
        </div>
      </div>
    </form>
  )
}
