import assert from "node:assert/strict"
import { test } from "node:test"
import { auth } from "@/lib/i18n/messages/auth"
import { chat } from "@/lib/i18n/messages/chat"
import { common } from "@/lib/i18n/messages/common"
import { settings } from "@/lib/i18n/messages/settings"
import { tasks } from "@/lib/i18n/messages/tasks"
import { views } from "@/lib/i18n/messages/views"
import { messages } from "@/lib/i18n/messages"

const files = { auth, chat, common, settings, tasks, views }

test("a key belongs in one file only", () => {
  const seen = new Map<string, string>()
  for (const [file, entries] of Object.entries(files))
    for (const key of Object.keys(entries)) {
      assert.equal(seen.get(key), undefined, key + " is also in " + file)
      seen.set(key, file)
    }
  assert.equal(Object.keys(messages).length, seen.size)
})

test("every key is translated, with its placeholders kept", () => {
  const names = (text: string) => (text.match(/\{\{\w+\}\}/g) ?? []).sort()
  for (const [key, texts] of Object.entries(messages)) {
    assert.equal(texts.length, 4, key)
    for (const text of texts) {
      assert.ok(text.trim(), key)
      assert.deepEqual(names(text), names(key), key)
    }
  }
})
