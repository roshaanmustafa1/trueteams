import { z } from "zod"

/** The ids this app makes: anything a PostgreSQL uuid column accepts. */
export const idSchema = z.guid("Not a valid id.")

/** Text PostgreSQL can store; it refuses the NUL character. */
export const textSchema = z
  .string()
  .refine((text) => !text.includes("\0"), "Contains an unsupported character.")
export const nonEmptyStringSchema = textSchema.trim().min(1)

/** A real calendar day written as YYYY-MM-DD. PostgreSQL has no year 0. */
export const calendarDaySchema = z.iso
  .date()
  .refine((day) => day >= "0001-01-01", "Not a valid day.")
/** A moment in UTC, as JSON.stringify writes a Date. */
export const timestampSchema = z.iso
  .datetime()
  .refine((time) => time >= "0001-01-01", "Not a valid time.")

export type Id = z.infer<typeof idSchema>
