import { useMemo, useSyncExternalStore } from "react"
import { idSchema } from "@trueteams/api-contracts"
import { requestFile } from "../../api/client"

/**
 * The app's own background: rolling waves, the owner's greys in light mode and
 * navy in dark mode. They fade into the page's colour toward the top.
 */
export const waves = {
  light: {
    horizon: "#3f3f46",
    wave: "#a1a1aa",
    crest: "#f4f4f5",
    opacity: 0.7,
  },
  dark: { horizon: "#1a3778", wave: "#0f2557", crest: "#2b4d94", opacity: 1 },
}
/** Small grey text on the light waves, which need it darker than usual. */
export const wavesText = "#282c33"
/** A small picture of them, for the choice in Settings. */
export const wavesCss = (mode: keyof typeof waves) =>
  `linear-gradient(to bottom, ${mode === "light" ? "#f7f8fa" : "#030818"} 20%, ${waves[mode].wave}, ${waves[mode].crest}, ${waves[mode].wave})`

/** The app's own background, or a picture by its id. */
export type Background = { kind: "default" } | { kind: "picture"; id: string }

export const backgroundKey = (chosen: Background) =>
  chosen.kind === "picture" ? chosen.id : "default"

/** Reads what was saved; anything unknown is the app's own background. */
export function parseBackground(saved: string | null): Background {
  return saved && idSchema.safeParse(saved).success
    ? { kind: "picture", id: saved }
    : { kind: "default" }
}

const storageKey = (viewer: string) => "trueteams:background:" + viewer
// Holds the choice as well, for browsers that block storage.
const chosen = new Map<string, string>()
const listeners = new Set<() => void>()

function subscribe(changed: () => void) {
  // Another tab changed it.
  const stored = (event: StorageEvent) => {
    if (!event.key?.startsWith("trueteams:background:")) return
    chosen.clear()
    changed()
  }
  listeners.add(changed)
  window.addEventListener("storage", stored)
  return () => {
    listeners.delete(changed)
    window.removeEventListener("storage", stored)
  }
}
function read(key: string) {
  let saved = chosen.get(key)
  if (saved === undefined) {
    try {
      saved = localStorage.getItem(key) ?? "default"
    } catch {
      saved = "default"
    }
    chosen.set(key, saved)
  }
  return saved
}
function write(key: string, value: string) {
  chosen.set(key, value)
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage is full or blocked: the choice lasts until a reload.
  }
  for (const changed of listeners) changed()
}

/** What this person chose on this device, like the colour theme. */
export function useBackground(viewer: string) {
  return parseBackground(
    useSyncExternalStore(
      subscribe,
      () => read(storageKey(viewer)),
      () => null
    )
  )
}
export function chooseBackground(viewer: string, next: Background) {
  write(storageKey(viewer), backgroundKey(next))
}

/** How a picture is shown behind the app. */
export type PictureLook = {
  /** In pixels, up to 30. */
  blur: number
  /** How much the overlay covers, in percent. */
  overlay: number
  /** Of the overlay, as #rrggbb. */
  color: string
  /** The colour of what is written straight on the page; auto reads best. */
  text: "auto" | "black" | "white"
}
export type PictureLooks = { light: PictureLook; dark: PictureLook }

export const defaultLooks: PictureLooks = {
  light: { blur: 4, overlay: 60, color: "#000000", text: "auto" },
  dark: { blur: 4, overlay: 60, color: "#030818", text: "auto" },
}

/** The colour as #rrggbb, with or without the # before it. */
export function hexColor(text: string) {
  const color = "#" + text.trim().toLowerCase().replace(/^#/, "")
  return /^#[0-9a-f]{6}$/.test(color) ? color : undefined
}

const field = (value: unknown, name: string): unknown =>
  typeof value === "object" && value !== null
    ? Object.entries(value).find(([key]) => key === name)?.[1]
    : undefined

/**
 * Anything missing or damaged has its default. Before there was "auto", the
 * mode's own colour was saved along with every change, so that one is no choice.
 */
function parseLook(
  saved: unknown,
  normal: PictureLook,
  old: unknown
): PictureLook {
  const number = (name: "blur" | "overlay", max: number) => {
    const value = field(saved, name)
    return typeof value === "number" && value >= 0 && value <= max
      ? Math.round(value)
      : normal[name]
  }
  const color = field(saved, "color")
  const text = field(saved, "text")
  return {
    blur: number("blur", 30),
    overlay: number("overlay", 100),
    color: (typeof color === "string" && hexColor(color)) || normal.color,
    text:
      (text === "black" || text === "white") && text !== old
        ? text
        : normal.text,
  }
}
export function parseLooks(saved: string | null): PictureLooks {
  let value: unknown
  try {
    value = JSON.parse(saved ?? "")
  } catch {
    return defaultLooks
  }
  const current = field(value, "version") === 2
  return {
    light: parseLook(
      field(value, "light"),
      defaultLooks.light,
      !current && "black"
    ),
    dark: parseLook(
      field(value, "dark"),
      defaultLooks.dark,
      !current && "white"
    ),
  }
}

const looksKey = (viewer: string) => storageKey(viewer) + ":look"

/** How this person wants a picture shown, for light and for dark mode. */
export function usePictureLooks(viewer: string) {
  const saved = useSyncExternalStore(
    subscribe,
    () => read(looksKey(viewer)),
    () => null
  )
  return useMemo(() => parseLooks(saved), [saved])
}
export function savePictureLooks(viewer: string, next: PictureLooks) {
  write(looksKey(viewer), JSON.stringify({ ...next, version: 2 }))
}

/** Red, green and blue, each from 0 to 255. */
export type Rgb = readonly [number, number, number]

/**
 * Black or white, whichever stands out more on a picture of this average
 * colour with the overlay over it.
 */
export function textOver(
  picture: Rgb,
  { color, overlay }: Pick<PictureLook, "color" | "overlay">
): "black" | "white" {
  const [red, green, blue] = picture.map((value, index) => {
    const over = parseInt(color.slice(1 + index * 2, 3 + index * 2), 16)
    const mixed = (value + ((over - value) * overlay) / 100) / 255
    return mixed <= 0.04045 ? mixed / 12.92 : ((mixed + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  const light = 0.2126 * red + 0.7152 * green + 0.0722 * blue
  // The two contrasts of WCAG: with white, and with black.
  return 1.05 / (light + 0.05) > (light + 0.05) / 0.05 ? "white" : "black"
}

/**
 * The average colour of the upper half, where most words on the page are.
 * Undefined if the browser does not let pictures be read.
 */
export function averageColor(image: HTMLImageElement): Rgb | undefined {
  const size = 32
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = size
  const context = canvas.getContext("2d", { willReadFrequently: true })
  if (!context) return undefined
  try {
    const { naturalWidth: width, naturalHeight: height } = image
    context.drawImage(image, 0, 0, width, height / 2, 0, 0, size, size)
    const { data } = context.getImageData(0, 0, size, size)
    const mean = (channel: number) => {
      let sum = 0
      for (let at = channel; at < data.length; at += 4) sum += data[at] ?? 0
      return sum / (size * size)
    }
    return [mean(0), mean(1), mean(2)]
  } catch {
    return undefined
  }
}

/** For words straight on the page: the colour chosen to suit the picture. */
export const pageText =
  "in-data-[page-text=black]:text-black in-data-[page-text=white]:text-white"
/** The same for small grey text. */
export const pageMutedText =
  "in-data-[page-text=black]:text-black/75 in-data-[page-text=white]:text-white/85"

export const backgroundsPath = (workspace: string) =>
  "/api/v1/workspaces/" + workspace + "/backgrounds"
export const requestBackground = (workspace: string, id: string) =>
  requestFile(backgroundsPath(workspace) + "/" + id)
