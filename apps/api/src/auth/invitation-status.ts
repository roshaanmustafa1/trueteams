import type { BetterAuthPlugin } from "better-auth"
import { createAuthEndpoint, sessionMiddleware } from "better-auth/api"
import { z } from "zod"
import { idSchema, type InvitationStatus } from "@trueteams/api-contracts"

type Invitation = {
  organizationId: string
  email: string
  status: "pending" | "accepted" | "rejected" | "canceled"
  expiresAt: Date
}

/**
 * Says why an invitation cannot be opened. get-invitation answers only for
 * pending ones, so a person who already joined would see a dead end. Nothing
 * about the workspace is told to anyone but the invited address.
 */
export function invitationStatus(requireVerifiedEmail: boolean) {
  return {
    id: "invitation-status",
    endpoints: {
      invitationStatus: createAuthEndpoint(
        "/invitation-status",
        {
          method: "GET",
          query: z.object({ id: z.string() }),
          use: [sessionMiddleware],
        },
        async (ctx) => {
          const { user } = ctx.context.session
          const { id } = ctx.query
          const invitation = idSchema.safeParse(id).success
            ? await ctx.context.adapter.findOne<Invitation>({
                model: "invitation",
                where: [{ field: "id", value: id }],
              })
            : null
          if (!invitation)
            return ctx.json<InvitationStatus>({ status: "invalid" })
          if (invitation.email.toLowerCase() !== user.email.toLowerCase())
            return ctx.json<InvitationStatus>({ status: "wrong-account" })
          if (requireVerifiedEmail && !user.emailVerified)
            return ctx.json<InvitationStatus>({ status: "unverified" })
          const member = await ctx.context.adapter.findOne({
            model: "member",
            where: [
              { field: "organizationId", value: invitation.organizationId },
              { field: "userId", value: user.id },
            ],
          })
          const expired =
            invitation.status === "pending" && invitation.expiresAt < new Date()
          return ctx.json<InvitationStatus>({
            status: expired ? "expired" : invitation.status,
            member: Boolean(member),
            organizationId: invitation.organizationId,
          })
        }
      ),
    },
  } satisfies BetterAuthPlugin
}
