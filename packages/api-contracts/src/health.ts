import { z } from "zod"

export const healthResponseSchema = z.object({
  status: z.literal("ok"),
})
/** What this server can do, for screens shown before sign-in. */
export const featuresResponseSchema = z.object({ email: z.boolean() })

export type HealthResponse = z.infer<typeof healthResponseSchema>
export type FeaturesResponse = z.infer<typeof featuresResponseSchema>
