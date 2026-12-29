import { useState } from "react"
import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import { chatKey, ContactAvatar, type Contact } from "./parts"
import type { Presence } from "./status"

/** Finds a person or team to write to, from the keyboard or by pointer. */
export function RecipientPicker({
  all,
  presence,
}: {
  all: Contact[]
  presence: Record<string, Presence>
}) {
  const { t } = useTranslation()
  const { openChat } = useWorkspace()
  const [query, setQuery] = useState("")
  const [highlight, setHighlight] = useState(0)
  const found = all.filter((c) =>
    c.name.toLowerCase().includes(query.trim().toLowerCase())
  )
  const current = Math.min(highlight, found.length - 1)
  return (
    <>
      <div className="px-3 pt-3">
        <input
          autoFocus
          role="combobox"
          aria-label={t("Recipient")}
          aria-expanded
          aria-controls="recipients"
          aria-activedescendant={
            found.length ? "to-" + chatKey(found[current]!.chat) : undefined
          }
          placeholder={t("Type a name")}
          className="h-10 w-full rounded-full border border-transparent bg-muted px-4 text-sm transition-colors outline-none focus:border-primary/50 focus:bg-card"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setHighlight(0)
          }}
          onKeyDown={(event) => {
            const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
            if (step && found.length) {
              event.preventDefault()
              setHighlight((current + step + found.length) % found.length)
            } else if (event.key === "Enter" && found.length) {
              event.preventDefault()
              openChat(found[current]!.chat)
            }
          }}
        />
      </div>
      <p className="px-4 pt-4 pb-1 text-[0.6875rem] font-semibold tracking-wider text-muted-foreground uppercase">
        {t("Suggested")}
      </p>
      <ul
        id="recipients"
        role="listbox"
        aria-label={t("Suggested")}
        className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-2"
      >
        {found.map((c, index) => (
          <li
            key={chatKey(c.chat)}
            id={"to-" + chatKey(c.chat)}
            role="option"
            aria-selected={index === current}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-xl px-2 py-2",
              index === current && "bg-primary/10"
            )}
            onMouseEnter={() => setHighlight(index)}
            onClick={() => openChat(c.chat)}
          >
            <ContactAvatar
              contact={c}
              className="size-10"
              presence={presence[c.member?.id ?? ""]}
            />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">
                {c.name}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {c.detail}
              </span>
            </span>
          </li>
        ))}
        {!found.length && (
          <li className="px-4 py-3 text-sm text-muted-foreground">
            {t("No match")}
          </li>
        )}
      </ul>
    </>
  )
}
