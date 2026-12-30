import { z } from "zod"
import { idSchema, timestampSchema } from "@trueteams/validation"

/**
 * The parts of Better Auth's responses under /api/auth that clients rely on.
 * Better Auth owns these routes; anything not listed is dropped on purpose,
 * the session token above all.
 */
export const sessionSchema = z
  .object({
    user: z.object({
      id: idSchema,
      name: z.string(),
      email: z.string(),
      emailVerified: z.boolean(),
      createdAt: timestampSchema,
    }),
  })
  // Better Auth's documented answer when signed out.
  .nullable()
/** A token means signed in; without one the address must be confirmed. */
export const signUpSchema = z
  .object({ token: z.string().nullable() })
  .transform(({ token }) => ({ signedIn: Boolean(token) }))
export const signInSchema = z.object({ user: z.object({ id: idSchema }) })
/** Where the browser goes to sign in with another service. */
export const socialSignInSchema = z.object({
  // The browser opens this address, so no other scheme is accepted.
  url: z.url({ protocol: /^https$/ }),
  redirect: z.literal(true),
})
export const signOutSchema = z.object({ success: z.literal(true) })
/** Password, profile and email requests that only confirm themselves. */
export const authStatusSchema = z.object({ status: z.literal(true) })
export const passwordChangedSchema = signInSchema

export const organizationSchema = z.object({ id: idSchema, name: z.string() })
export const organizationListSchema = z.array(organizationSchema)
export const invitationSchema = z.object({
  id: idSchema,
  email: z.string(),
  role: z.string().nullable(),
  status: z.string(),
  expiresAt: timestampSchema,
  createdAt: timestampSchema,
})
export const invitationListSchema = z.array(invitationSchema)
export const invitationDetailsSchema = z.object({
  organizationId: idSchema,
  organizationName: z.string(),
  inviterEmail: z.string(),
  email: z.string(),
})
export const invitationAnswerSchema = z.object({
  invitation: z.object({ id: idSchema, status: z.string() }),
})
/** Our own route: why an invitation can or cannot be opened. */
export const invitationStatusSchema = z.object({
  status: z.enum([
    "invalid",
    "wrong-account",
    "unverified",
    "pending",
    "expired",
    "accepted",
    "rejected",
    "canceled",
  ]),
  member: z.boolean().optional(),
  organizationId: idSchema.optional(),
})

export type Session = NonNullable<z.infer<typeof sessionSchema>>
export type Organization = z.infer<typeof organizationSchema>
export type InvitationRecord = z.infer<typeof invitationSchema>
export type InvitationDetails = z.infer<typeof invitationDetailsSchema>
export type InvitationStatus = z.infer<typeof invitationStatusSchema>
