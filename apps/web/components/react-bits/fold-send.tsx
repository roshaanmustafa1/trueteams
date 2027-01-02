// Based on FoldSend from React Bits (https://reactbits.dev), MIT + Commons
// Clause, (c) David Haz. Here the form around it does the sending and says how
// that goes, and the button is as wide as its longest label.
"use client"

import { LazyMotion, useReducedMotion } from "motion/react"
import * as m from "motion/react-m"
import { useEffect, useEffectEvent, useState } from "react"
import { cn } from "@/lib/utils"
import { loadMotion } from "./load-motion"

/** Milliseconds. */
const FOLD = 480
const FLIGHT = 570
const SHOWN = 1700
const EASE = [0.22, 1, 0.36, 1] as const

/** Each part of the plane: open, half folded and folded. */
const folds = [
  [
    "M4 12 Q2 11 4 10.4 L26 3.8 Q29 3 28 6 L21 28 Q20.4 30 19.3 28 L14 18 Q13.8 17.5 13.2 17.2 Z",
    "M4 11 Q2 10 4 10 L28 9 Q30 9 28 11 L9 23 Q7 24 8 22 L12 16 Q12.5 15 11 14.5 Z",
    "M4 9 Q2 7 5 7.4 L29 11 Q31 11.4 29 13 L9 27 Q7 28 8 26 L11 16 Q11.2 15.4 10.5 15 Z",
  ],
  ["M14 18 L27.5 4.5", "M12 15 L28 10", "M11 15.5 L29 12"],
  ["M14 18 L14 18 L14 18", "M12 15 L9 22 L15 18", "M11 15.5 L16 22 L17 14.5"],
] as const
const trails = ["M-6 17 Q55 14 148 -114", "M2 23 Q45 22 103 -42"]

const drawing = {
  viewBox: "0 0 32 32",
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  className: "block size-full overflow-visible",
} as const

type Stage = "ready" | "fold" | "wait" | "fly" | "done"

/** The plane folds while it waits for an answer, and takes off on success. */
function Plane({ stage, still }: { stage: Stage; still: boolean }) {
  const folding = stage === "fold" && !still
  const flying = stage === "fly" && !still
  const folded = stage !== "ready"
  return (
    <span
      className={cn(
        "absolute inset-0 zoom-in-75 fade-in motion-safe:animate-in motion-safe:duration-200 rtl:-scale-x-100",
        // Takes the button's colour where it leaves the button.
        flying && "text-primary transition-colors delay-200 duration-100"
      )}
    >
      {flying && (
        <svg
          {...drawing}
          className="absolute inset-0 size-full overflow-visible"
        >
          {trails.map((d, i) => (
            <m.path
              key={d}
              d={d}
              strokeWidth={i ? 1.5 : 2}
              initial={{ pathLength: 0, pathOffset: 0, opacity: 0 }}
              animate={{
                pathLength: [0, 0.16, 0.28, 0],
                pathOffset: [0, 0, 0.24, 0.98],
                opacity: [0, 0.5, 0.36, 0],
              }}
              transition={{
                duration: FLIGHT / 1000,
                times: [0, 0.4, 0.7, 1],
                ease: "easeIn",
              }}
            />
          ))}
        </svg>
      )}
      <m.span
        className="absolute inset-0 block transform-3d"
        initial={false}
        animate={
          flying
            ? {
                x: [0, -6, 14, 54, 94],
                y: [0, 2, -4, -30, -88],
                rotate: [0, 6, -6, -23, -43],
                rotateX: [0, 23, 4, -24, -55],
                scale: [1, 0.94, 1.1, 0.94, 0.55],
                opacity: [1, 1, 1, 0.92, 0],
              }
            : stage === "wait" && !still
              ? { y: [0, -2, 0], rotate: [0, -4, 0] }
              : { x: 0, y: 0, rotate: 0, rotateX: 0, scale: 1, opacity: 1 }
        }
        transition={
          flying
            ? {
                duration: FLIGHT / 1000,
                times: [0, 0.18, 0.46, 0.74, 1],
                ease: "easeIn",
              }
            : stage === "wait" && !still
              ? { duration: 1.15, ease: "easeInOut", repeat: Infinity }
              : { duration: still ? 0 : 0.18 }
        }
      >
        <m.svg
          {...drawing}
          strokeWidth="2.15"
          initial={false}
          animate={
            folding
              ? {
                  scale: [1, 0.86, 1],
                  rotate: [0, -16, 0],
                  rotateX: [0, 58, -10, 0],
                  rotateY: [0, 20, 0],
                }
              : { scale: 1, rotate: 0, rotateX: 0, rotateY: 0 }
          }
          transition={{ duration: FOLD / 1000, ease: "easeInOut" }}
        >
          {folds.map(([open, half, closed], i) => {
            // Only there once the plane is folded.
            const wing = i === 2
            return (
              <m.path
                key={open}
                initial={false}
                fill="currentColor"
                fillOpacity={wing ? 0.29 : 0}
                strokeWidth={wing ? 1.45 : 2.15}
                animate={{
                  d: folding ? [open, half, closed] : folded ? closed : open,
                  opacity: wing ? (folded ? 0.85 : 0) : 1,
                }}
                transition={{
                  duration: folding ? FOLD / 1000 : 0,
                  ease: "easeInOut",
                }}
              />
            )
          })}
        </m.svg>
      </m.span>
    </span>
  )
}

/** The mark that replaces the plane: a tick, or an arrow to try again. */
function Mark({ failed, still }: { failed: boolean; still: boolean }) {
  const transition = { duration: still ? 0 : 0.32, ease: EASE }
  return (
    <m.svg
      {...drawing}
      strokeWidth="2.6"
      initial={
        still ? false : { scale: 0.65, rotate: failed ? -120 : -10, opacity: 0 }
      }
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={transition}
    >
      {failed ? (
        <path d="M5 11 A12 12 0 1 1 5 21 M5 4 V12 H13" />
      ) : (
        <m.path
          d="M5.5 16 L12.5 23 L26.5 9"
          initial={still ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={transition}
        />
      )}
    </m.svg>
  )
}

/**
 * The submit button of a form that sends something: its paper plane folds while
 * the form is pending and flies off once it is sent.
 */
export function FoldSend({
  pending,
  failed,
  label,
  pendingLabel,
  successLabel,
  retryLabel,
  className,
}: {
  /** The form is sending. When that ends without `failed`, it was sent. */
  pending: boolean
  failed: boolean
  label: string
  /** Read aloud while it sends; the button shows only the plane then. */
  pendingLabel: string
  successLabel: string
  retryLabel: string
  className?: string
}) {
  const still = useReducedMotion() ?? false
  const [stage, setStage] = useState<Stage>("ready")
  if (pending && (stage === "ready" || stage === "fly" || stage === "done"))
    setStage("fold")
  if (!pending && stage === "wait") setStage(failed ? "ready" : "fly")

  // An answer that comes early waits for the plane to be folded.
  const next = useEffectEvent(() => {
    if (stage === "fold") setStage(pending ? "wait" : failed ? "ready" : "fly")
    else setStage(stage === "fly" ? "done" : "ready")
  })
  useEffect(() => {
    if (stage === "ready" || stage === "wait") return
    const time =
      stage === "done" ? SHOWN : still ? 0 : stage === "fold" ? FOLD : FLIGHT
    const timer = setTimeout(next, time)
    return () => clearTimeout(timer)
  }, [stage, still])

  const busy = stage === "fold" || stage === "wait" || stage === "fly"
  const done = stage === "done"
  const retry = stage === "ready" && failed
  const text = done ? successLabel : retry ? retryLabel : label
  return (
    <LazyMotion features={loadMotion} strict>
      <button
        type="submit"
        aria-label={busy ? pendingLabel : text}
        aria-disabled={busy}
        aria-busy={busy}
        onClick={(event) => {
          if (busy) event.preventDefault()
        }}
        className={cn(
          "group/send relative isolate inline-grid h-10 shrink-0 cursor-pointer place-items-center rounded-full px-4 text-sm font-medium whitespace-nowrap text-button-foreground outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-disabled:cursor-progress motion-safe:transition-[scale] motion-safe:active:scale-97",
          className
        )}
      >
        {/* Keeps the button as wide as its longest label. */}
        <span
          aria-hidden
          className="invisible col-start-1 row-start-1 grid ps-6.5 *:[grid-area:1/1]"
        >
          <span>{label}</span>
          <span>{successLabel}</span>
          <span>{retryLabel}</span>
        </span>
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 -z-10 mx-auto rounded-full bg-button bg-(image:--primary-image) shadow-sm ease-out group-hover/send:bg-button-hover motion-safe:transition-[width,background-color] motion-safe:duration-320",
            busy ? "w-13 motion-safe:delay-75" : "w-full"
          )}
        />
        <span aria-hidden className="col-start-1 row-start-1 flex items-center">
          <span className="relative size-4.5 shrink-0 perspective-[160px]">
            {done || retry ? (
              <Mark key={stage} failed={retry} still={still} />
            ) : (
              <Plane stage={stage} still={still} />
            )}
          </span>
          <span
            className={cn(
              "grid ease-out motion-safe:transition-[grid-template-columns,opacity] motion-safe:duration-320",
              busy ? "grid-cols-[0fr] opacity-0" : "grid-cols-[1fr]"
            )}
          >
            <span className="overflow-hidden">
              <span
                key={text}
                className="block ps-2 fade-in slide-in-from-bottom-1 motion-safe:animate-in motion-safe:duration-250"
              >
                {text}
              </span>
            </span>
          </span>
        </span>
      </button>
      <span role="status" className="sr-only">
        {busy ? pendingLabel : done ? successLabel : ""}
      </span>
    </LazyMotion>
  )
}
