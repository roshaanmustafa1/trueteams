import { cn } from "@/lib/utils"

/** A person's picture, or their initials. */
export function Avatar({
  member,
  className,
}: {
  member: { name: string; image?: string | null }
  className?: string
}) {
  return (
    <span
      aria-hidden
      title={member.name}
      className={cn(
        "grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-secondary text-xs font-semibold text-secondary-foreground",
        className
      )}
    >
      {/* Only inline images: a remote address could track who views it. */}
      {member.image?.startsWith("data:image/") ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={member.image}
          alt=""
          // On a card, dragging starts the card and not the picture.
          draggable={false}
          className="size-full object-cover"
        />
      ) : (
        member.name
          .split(" ")
          .map((n) => n[0])
          .join("")
      )}
    </span>
  )
}
