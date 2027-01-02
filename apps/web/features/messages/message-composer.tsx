import { FileRow } from "@/components/ui/file-row"
import { FormError } from "@/components/ui/form-error"
import {
  ImageIcon,
  PaperclipIcon,
  SendHorizontalIcon,
  SmileIcon,
} from "@/components/icons/hover-icons"
import { useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { fileFits } from "@/lib/files"
import { cn } from "@/lib/utils"
import { iconButton } from "./styles"

const emojis = [..."😀😂😊😍😎🤔😅😢😡👍👎👏🙏💪🔥🎉✅❌💚👀🚀💡📌⏰"]

/** The message box with its file, emoji and send controls. */
export function MessageComposer({
  name,
  stale,
  onType,
  onSend,
}: {
  /** Who the message is for. */
  name: string
  /** The messages shown may be out of date. */
  stale: boolean
  onType: (text: string) => void
  /** Shows the message in the chat, which also reports how sending went. */
  onSend: (body: string, file?: File) => void
}) {
  const { t } = useTranslation()
  const [file, setFile] = useState<File>()
  const [draft, setDraft] = useState("")
  const [picking, setPicking] = useState(false)
  const [problem, setProblem] = useState("")
  const box = useRef<HTMLTextAreaElement>(null)

  function type(text: string) {
    onType(text)
    setDraft(text)
  }

  function send() {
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
    >
      {(problem || stale) && (
        <FormError className="px-1 pb-1.5 text-xs">
          {problem || t("New messages could not be loaded. Retrying.")}
        </FormError>
      )}
      <div className="rounded-xl border border-input transition-colors focus-within:border-primary/60">
        <textarea
          ref={box}
          autoFocus
          aria-label={t("Message {{name}}", { name: name })}
          placeholder={t("Write a message…")}
          rows={2}
          maxLength={4000}
          value={draft}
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
        {file && (
          <FileRow
            file={file}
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
                className="cursor-pointer rounded p-1 text-lg hover:bg-muted focus-visible:outline-ring"
                onClick={() => {
                  setDraft((text) => text + emoji)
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
          {(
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
            aria-label={t("Send")}
            title={t("Send")}
            className="ms-auto size-8 rounded-full p-0"
            disabled={!draft.trim() && !file}
          >
            <SendHorizontalIcon className="size-4" />
          </Button>
        </div>
      </div>
    </form>
  )
}
