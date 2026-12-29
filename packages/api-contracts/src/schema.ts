import type { z } from "zod"

/** A runtime contract, for code that uses schemas without depending on Zod. */
export type Schema<T> = z.ZodType<T>
