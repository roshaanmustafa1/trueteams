type Item = Record<string, unknown>
const isObject = (value: unknown): value is Item =>
  typeof value === "object" && value !== null

/**
 * The next plain data, using the old object wherever nothing in it changed.
 * Freshly loaded data then only looks new where it is, so React renders just
 * those parts. List items are matched by id, so moving one keeps the others.
 */
export function keepSame<T>(before: T | undefined, next: T): T {
  if (Object.is(before, next)) return next
  if (!isObject(before) || !isObject(next)) return next
  if (Array.isArray(before) !== Array.isArray(next)) return next
  if (Array.isArray(next)) {
    const old: unknown[] = Array.isArray(before) ? before : []
    const byId = new Map(
      old
        .filter(isObject)
        .flatMap((item) => ("id" in item ? [[item.id, item]] : []))
    )
    const merged = next.map((item: unknown, index) =>
      keepSame(
        isObject(item) && "id" in item ? byId.get(item.id) : old[index],
        item
      )
    )
    const same =
      old.length === merged.length && merged.every((item, i) => item === old[i])
    return (same ? before : merged) as T
  }
  const merged: Item = {}
  let same = Object.keys(before).length === Object.keys(next).length
  for (const [key, value] of Object.entries(next)) {
    merged[key] = keepSame(before[key], value)
    if (!(key in before) || merged[key] !== before[key]) same = false
  }
  return same ? before : (merged as T)
}
