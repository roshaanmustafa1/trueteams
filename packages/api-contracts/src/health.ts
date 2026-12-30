import { z } from "zod"

export const healthResponseSchema = z.object({
  status: z.literal("ok"),
})
/** What this server can do, for screens shown before sign-in. */
export const featuresResponseSchema = z.object({
  email: z.boolean(),
  /** Which other services can be used to sign in. */
  social: z.object({ google: z.boolean(), github: z.boolean() }),
})

export type HealthResponse = z.infer<typeof healthResponseSchema>
export type FeaturesResponse = z.infer<typeof featuresResponseSchema>
