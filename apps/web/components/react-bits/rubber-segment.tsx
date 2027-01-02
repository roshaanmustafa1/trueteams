// Based on RubberSegment from React Bits (https://reactbits.dev), MIT + Commons
// Clause, (c) David Haz. Here the choices stay ordinary buttons, and a control
// that is rendered anew by its own choice goes on from where it was.
"use client"

import { motionValue, type MotionValue } from "motion/react"
import {
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react"
import { useTranslation } from "react-i18next"
import { AlertCount } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** The room around the thumb, as in the classes below. */
const INSET = 3
/** Pixels the trailing edge lands past its place before it relaxes. */
const SQUASH = 3
/** Pixels a second from which letting go counts as a flick. */
const FLICK = 110
const MAX_VELOCITY = 2000
const DEADZONE = 4
const RUBBER = 0.55
/** How much of its speed a flicked thumb keeps, frame by frame. */
const GLIDE = 1 - 0.1 * 0.05 ** 0.75
/** A control that comes back within this time was only rendered anew. */
const RESUME_MS = 1000

type Edges = { l: number; r: number }
type Engine = typeof import("./motion-features").animate

// Loaded after the page; until then the thumb jumps.
let engine: Engine | undefined
function loadEngine() {
  if (engine) return
  import("./motion-features").then(
    (loaded) => {
      engine = loaded.animate
    },
    // Offline, or replaced by a newer deploy: it goes on jumping.
    () => {}
  )
}

const places = new Map<string, Edges & { index: number; time: number }>()

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))
const rubber = (over: number, size: number) =>
  (over * size * RUBBER) / (size + RUBBER * over)
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches

/** The moving part: two edges that travel on their own, which stretches it. */
class Thumb {
  readonly left: MotionValue<number> = motionValue(0)
  readonly right: MotionValue<number> = motionValue(0)
  slots: Edges[] = []
  private width = 0
  private turn = 0
  private timer: ReturnType<typeof setTimeout> | undefined

  /** Reads where the choices are; says whether that changed. */
  measure(track: HTMLElement) {
    const width = track.offsetWidth - INSET * 2
    const slots = [...track.querySelectorAll("button")].map((button) => {
      const l = button.offsetLeft - INSET
      return { l, r: l + button.offsetWidth }
    })
    const same =
      width === this.width &&
      slots.length === this.slots.length &&
      slots.every(
        ({ l, r }, i) => l === this.slots[i]?.l && r === this.slots[i]?.r
      )
    this.width = width
    this.slots = slots
    return !same
  }

  draw(element: HTMLElement) {
    const end = Math.max(0, this.width - this.right.get())
    const start = Math.max(0, this.left.get())
    element.style.clipPath = `inset(0 ${end}px 0 ${start}px round 999px)`
  }

  stop() {
    clearTimeout(this.timer)
    this.turn += 1
    this.left.stop()
    this.right.stop()
  }

  place({ l, r }: Edges) {
    this.stop()
    this.left.jump(l)
    this.right.jump(r)
  }

  jump(index: number) {
    const slot = this.slots[index]
    if (slot) this.place(slot)
  }

  /** Reaches over the old and the new place, then lets go of the old one. */
  travel(from: number, to: number) {
    const slot = this.slots[to]
    if (!slot) return
    if (!engine || still()) return this.jump(to)
    this.stop()
    const reach = 1 / Math.sqrt(Math.abs(to - from) || 1)
    const tween = { duration: 0.19, ease: [0.23, 1, 0.32, 1] as const }
    const l = Math.min(this.left.get(), slot.l)
    const r = Math.max(this.right.get(), slot.r)
    engine(this.left, slot.l + (l - slot.l) * reach, tween)
    engine(this.right, slot.r + (r - slot.r) * reach, tween)
    this.timer = setTimeout(() => this.land(to, undefined, true), 105)
  }

  /** Springs into place, at the speed it was let go with if it was held. */
  land(to: number, thrown: number | undefined, squash: boolean) {
    const slot = this.slots[to]
    if (!slot) return
    const animate = engine
    if (!animate || still()) return this.jump(to)
    const turn = ++this.turn
    const flick = thrown !== undefined && Math.abs(thrown) > FLICK
    const middle = (this.left.get() + this.right.get()) / 2
    const dir = (slot.l + slot.r) / 2 >= middle ? 1 : -1
    const [lead, leadTo, trail, trailTo] =
      dir > 0
        ? [this.right, slot.r, this.left, slot.l]
        : [this.left, slot.l, this.right, slot.r]
    const velocity = (edge: MotionValue<number>) =>
      clamp(thrown ?? edge.getVelocity(), -MAX_VELOCITY, MAX_VELOCITY)
    const spring = { type: "spring" as const, duration: 0.3, bounce: 0 }
    animate(lead, leadTo, {
      ...spring,
      ...(flick && { duration: 0.4, bounce: 0.2 }),
      velocity: velocity(lead),
    })
    void animate(trail, squash ? trailTo + dir * SQUASH : trailTo, {
      ...spring,
      velocity: velocity(trail),
    }).then(() => {
      if (squash && this.turn === turn)
        animate(trail, trailTo, { ...spring, duration: 0.16 })
    })
  }

  /** Follows the pointer, and gives way like rubber at either end. */
  hold(left: number, size: number) {
    const most = this.width - size
    const over = still() ? 0 : Math.max(-left, left - most, 0)
    const l = clamp(left, 0, most)
    this.left.set(left > most ? l + rubber(over, size) : l)
    this.right.set(left < 0 ? l + size - rubber(over, size) : l + size)
  }

  /** The choice nearest to where it would come to rest. */
  target(thrown: number, from: number) {
    const rest =
      (this.left.get() + this.right.get()) / 2 +
      ((thrown / 1000) * GLIDE) / (1 - GLIDE)
    const away = this.slots.map(({ l, r }) => Math.abs((l + r) / 2 - rest))
    const nearest = away.indexOf(Math.min(...away))
    return nearest === from && Math.abs(thrown) > FLICK
      ? clamp(from + Math.sign(thrown), 0, this.slots.length - 1)
      : nearest
  }
}

type Hold = {
  pointer: number
  start: number
  /** From the thumb's left edge to the pointer, and the thumb's width. */
  grip: number
  size: number
  live: boolean
  path: { time: number; x: number }[]
}

/** Pixels a second over the last tenth of a second. */
function speedOf(path: Hold["path"], now: number) {
  const recent = path.filter(({ time }) => now - time <= 100)
  const first = recent[0]
  const last = recent.at(-1)
  return first && last && last.time - first.time >= 8
    ? ((last.x - first.x) / (last.time - first.time)) * 1000
    : 0
}

type Option<T extends string> = {
  value: T
  label: string
  /** What waits there; nothing is shown at zero. */
  count?: number | undefined
}

function OptionLabel({ label, count = 0 }: Omit<Option<string>, "value">) {
  return (
    <>
      <span className="truncate">{label}</span>
      <AlertCount count={count} />
    </>
  )
}

/** A pill of choices whose rubber thumb can be tapped, dragged and flicked. */
export function RubberSegment<T extends string>({
  id,
  options,
  value,
  onChange,
  label,
  nav = false,
  fill = false,
}: {
  /** Carries the thumb over when choosing renders the control anew. */
  id: string
  options: readonly Option<T>[]
  value: T
  onChange: (value: T) => void
  /** Names the group for screen readers. */
  label: string
  /** The choices are pages. */
  nav?: boolean
  /** The choices share the whole width equally. */
  fill?: boolean
}) {
  const { t } = useTranslation()
  const [thumb] = useState(() => new Thumb())
  const track = useRef<HTMLDivElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const held = useRef<Hold | null>(null)
  // The click that ends a drag is not a choice.
  const dragged = useRef(false)
  /** Where the thumb is, or is going. */
  const at = useRef(-1)
  const index = options.findIndex((option) => option.value === value)

  useLayoutEffect(() => {
    const box = track.current
    const shown = layer.current
    if (!box || !shown) return
    loadEngine()
    const draw = () => thumb.draw(shown)
    const unfollow = [
      thumb.left.on("change", draw),
      thumb.right.on("change", draw),
    ]
    const resized = new ResizeObserver(() => {
      if (!thumb.measure(box)) return
      thumb.jump(at.current)
      draw()
    })
    resized.observe(box)
    return () => {
      resized.disconnect()
      for (const stop of unfollow) stop()
      places.set(id, {
        l: thumb.left.get(),
        r: thumb.right.get(),
        index: at.current,
        time: performance.now(),
      })
      thumb.stop()
      at.current = -1
    }
  }, [id, thumb])

  useLayoutEffect(() => {
    if (at.current === index || !track.current || !layer.current) return
    const first = at.current < 0
    at.current = index
    thumb.measure(track.current)
    const last = first ? places.get(id) : undefined
    if (last && last.index >= 0 && performance.now() - last.time < RESUME_MS) {
      thumb.place(last)
      thumb.travel(last.index, index)
    } else thumb.jump(index)
    thumb.draw(layer.current)
  }, [id, index, thumb])

  function choose(to: number) {
    const option = options[to]
    if (!option) return
    at.current = to
    if (to !== index) onChange(option.value)
  }

  const within = (event: ReactPointerEvent<HTMLElement>) =>
    event.clientX - event.currentTarget.getBoundingClientRect().left - INSET

  function press(event: ReactPointerEvent<HTMLElement>) {
    dragged.current = false
    if (held.current || event.button !== 0) return
    // There a finger scrolls the row.
    if (!fill && event.pointerType === "touch") return
    const x = within(event)
    const l = thumb.left.get()
    const r = thumb.right.get()
    if (x < l || x > r) return
    held.current = {
      pointer: event.pointerId,
      start: x,
      grip: x - l,
      size: r - l,
      live: false,
      path: [{ time: event.timeStamp, x }],
    }
  }

  function drag(event: ReactPointerEvent<HTMLElement>) {
    const hold = held.current
    if (hold?.pointer !== event.pointerId) return
    // Let go outside of the control, before it had the pointer.
    if (!event.buttons) {
      held.current = null
      return
    }
    const x = within(event)
    hold.path = [...hold.path.slice(-7), { time: event.timeStamp, x }]
    if (!hold.live) {
      if (Math.abs(x - hold.start) < DEADZONE) return
      hold.live = true
      dragged.current = true
      event.currentTarget.setPointerCapture(event.pointerId)
      thumb.stop()
      hold.grip = hold.start - thumb.left.get()
      hold.size = thumb.right.get() - thumb.left.get()
    }
    thumb.hold(x - hold.grip, hold.size)
  }

  function drop(event: ReactPointerEvent<HTMLElement>) {
    const hold = held.current
    if (hold?.pointer !== event.pointerId) return
    held.current = null
    if (!hold.live) return
    const lost = event.type !== "pointerup"
    const thrown = lost ? 0 : speedOf(hold.path, event.timeStamp)
    const to = lost ? index : thumb.target(thrown, index)
    thumb.land(to, thrown, Math.abs(thrown) > FLICK)
    choose(to)
  }

  const Group = nav ? "nav" : "div"
  const slot = cn("sm:px-4", fill && "min-w-0 flex-1 basis-0 px-1 sm:px-1")
  return (
    <Group
      aria-label={label}
      {...(!nav && { role: "group" })}
      className={cn(
        "max-w-full overflow-x-auto rounded-full border border-transparent",
        fill ? "bg-muted" : "w-fit bg-card shadow-soft"
      )}
    >
      <div
        ref={track}
        className={cn(
          "relative flex p-[3px] select-none",
          fill ? "touch-pan-y" : "w-max"
        )}
        onPointerDown={press}
        onPointerMove={drag}
        onPointerUp={drop}
        onPointerCancel={drop}
        onLostPointerCapture={drop}
      >
        {options.map((option, i) => {
          const chosen = i === index
          return (
            <Button
              key={option.value}
              type="button"
              variant="ghost"
              size="xs"
              {...(nav
                ? { "aria-current": chosen ? ("page" as const) : undefined }
                : { "aria-pressed": chosen })}
              className={cn(
                slot,
                "text-muted-foreground hover:bg-transparent focus-visible:ring-offset-0 motion-safe:transition-[color,scale] motion-safe:active:scale-96",
                chosen && "cursor-grab active:scale-100 active:cursor-grabbing"
              )}
              onClick={(event) => {
                if (chosen || (dragged.current && event.detail)) return
                thumb.travel(index, i)
                choose(i)
              }}
            >
              <OptionLabel label={option.label} count={option.count} />
              {Boolean(option.count) && (
                <span className="sr-only">
                  {t("{{count}} unread", { count: option.count })}
                </span>
              )}
            </Button>
          )
        })}
        {/* The same labels in the colours of the thumb, which uncovers them. */}
        <div
          ref={layer}
          aria-hidden
          className="pointer-events-none absolute inset-[3px] flex bg-button text-button-foreground [clip-path:inset(0_100%_0_0)]"
        >
          {options.map((option) => (
            <span
              key={option.value}
              className={cn(
                buttonVariants({ variant: "ghost", size: "xs" }),
                slot
              )}
            >
              <OptionLabel label={option.label} count={option.count} />
            </span>
          ))}
        </div>
      </div>
    </Group>
  )
}
