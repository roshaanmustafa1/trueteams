import { z } from "zod"
import { nonEmptyStringSchema } from "@trueteams/validation"
import type { Result } from "@trueteams/types"

/** The code of every error status the API answers with. */
export const errorCodes = {
  400: "invalid_request",
  401: "unauthenticated",
  403: "forbidden",
  404: "not_found",
  409: "conflict",
  411: "length_required",
  413: "too_large",
  415: "unsupported_media_type",
  422: "unprocessable",
  429: "rate_limited",
  500: "internal_error",
  503: "unavailable",
} as const

/** Codes stay open: a client must cope with one it does not know. */
export const apiErrorSchema = z.object({
  code: nonEmptyStringSchema,
  message: nonEmptyStringSchema,
  requestId: z.string().optional(),
})

/** What to read from a failed response; Better Auth may leave out the code. */
export const errorBodySchema = apiErrorSchema.partial({ code: true })

export type ApiError = z.infer<typeof apiErrorSchema>
export type ApiResult<T> = Result<T, ApiError>
