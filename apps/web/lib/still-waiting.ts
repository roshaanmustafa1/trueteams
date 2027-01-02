/** Something shown before the server has answered. */
export type Waiting = {
  /** What the server already had then; unknown while nothing was loaded. */
  before: ReadonlySet<string> | undefined
}

/**
 * What a fresh answer does not hold yet, oldest first. The server may already
 * list something whose own request is still running, which must not show twice.
 * Each row stands for one, so two alike are not taken for the same.
 */
export function stillWaiting<W extends Waiting, R extends { id: string }>(
  waiting: W[],
  rows: R[],
  same: (one: W, row: R) => boolean
): W[] {
  const taken = new Set<string>()
  const rest = waiting.filter((one) => {
    const row = rows.find(
      (row) =>
        one.before &&
        !one.before.has(row.id) &&
        !taken.has(row.id) &&
        same(one, row)
    )
    if (row) taken.add(row.id)
    return !row
  })
  return taken.size ? rest.map((one) => withKnown(one, taken)) : waiting
}

/** Keeps rows that belong to something else from being taken for this one. */
export const withKnown = <W extends Waiting>(
  one: W,
  ids: Iterable<string>
): W =>
  one.before ? { ...one, before: new Set([...one.before, ...ids]) } : one

/** What is left once one of them is saved and is among these rows. */
export function withoutSaved<W extends Waiting, R extends { id: string }>(
  waiting: W[],
  saved: W,
  rows: R[],
  same: (one: W, row: R) => boolean
): W[] {
  const row = rows.find((row) => !saved.before?.has(row.id) && same(saved, row))
  const rest = waiting.filter((one) => one !== saved)
  return row ? rest.map((one) => withKnown(one, [row.id])) : rest
}
