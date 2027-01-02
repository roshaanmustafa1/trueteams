import type { Move } from "../dashboard/data/task-fields"
import type { Task } from "../dashboard/model"

/** Names the hidden text that tells keyboard users how to move a card. */
export const cardHelp = "card-move-help"

/** A card of a list as it is laid out: from its top edge, `height` down. */
export type Slot = { id: string; top: number; height: number }

/** Where a card held at height `y` would land among the other cards. */
export function spotAt(
  id: string,
  stage: Task["stage"],
  slots: Slot[],
  y: number
): Move {
  const next = slots.find((slot) => y < slot.top + slot.height / 2)
  const target = (next ?? slots.at(-1))?.id
  return {
    type: "move",
    id,
    stage,
    ...(target ? { anchor: target, after: !next } : {}),
  }
}

/** False when the move puts the card back where it already is. */
export function changesOrder(tasks: Task[], move: Move) {
  const source = tasks.find((t) => t.id === move.id)
  if (!source || source.stage !== move.stage) return true
  const column = tasks.filter((t) => t.stage === move.stage)
  const rest = column.filter((t) => t.id !== move.id)
  const anchor = rest.findIndex((t) => t.id === move.anchor)
  return anchor >= 0 && anchor + Number(!!move.after) !== column.indexOf(source)
}
