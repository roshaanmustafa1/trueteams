import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import type { Project } from "../dashboard/model"
import { tones } from "../dashboard/tones"

/** A project's picture, or an icon on its color. */
export function ProjectMark({
  project,
  className,
  children,
}: {
  project: Pick<Project, "accent" | "image">
  /** Its size and its corners. */
  className: string
  /** The icon to show without a picture. */
  children: ReactNode
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden",
        tones[project.accent],
        className
      )}
    >
      {/* Only inline images: a remote address could track who views it. */}
      {project.image?.startsWith("data:image/") ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={project.image}
          alt=""
          draggable={false}
          className="size-full object-cover"
        />
      ) : (
        children
      )}
    </span>
  )
}
