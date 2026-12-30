import { randomUUID } from "node:crypto"
import { betterAuth } from "better-auth"
import { APIError, createAuthMiddleware } from "better-auth/api"
import { memoryAdapter } from "better-auth/adapters/memory"
import { prismaAdapter } from "better-auth/adapters/prisma"
import { organization } from "better-auth/plugins"
import { createAccessControl } from "better-auth/plugins/access"
import {
  adminAc,
  defaultStatements,
  memberAc,
  ownerAc,
} from "better-auth/plugins/organization/access"
import { idSchema } from "@trueteams/api-contracts"
import { CLIENT_IP_HEADER } from "../common/http.js"
import type { Config } from "../config.js"
import type { Database } from "../database/client.js"
import type { Mailer } from "../mail/mailer.js"
import { invitationStatus } from "./invitation-status.js"

const access = createAccessControl(defaultStatements)
const roles = {
  owner: access.newRole(ownerAc.statements),
  admin: access.newRole(adminAc.statements),
  member: access.newRole(memberAc.statements),
  // Spelled out, so widening what members may do never widens viewers.
  viewer: access.newRole({
    organization: [],
    member: [],
    invitation: [],
    team: [],
    ac: ["read"],
  }),
}

// Other members load this, so a remote address is not accepted.
const inlineImage = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/

/** Values PostgreSQL cannot store would otherwise fail as a 500. */
const checkInput = createAuthMiddleware(async (ctx) => {
  const values = [ctx.query, ctx.body, ctx.body?.data].flatMap((part) =>
    part && typeof part === "object" ? Object.values(part) : []
  )
  if (values.some((v) => typeof v === "string" && v.includes("\0")))
    throw new APIError("BAD_REQUEST", {
      message: "Contains an unsupported character.",
    })
  const image: unknown = ctx.body?.image
  if (
    (ctx.path === "/update-user" || ctx.path === "/sign-up/email") &&
    image != null &&
    !(typeof image === "string" && inlineImage.test(image))
  )
    throw new APIError("BAD_REQUEST", { message: "That photo is not valid." })
  if (!ctx.path?.startsWith("/organization/")) return
  const ids: unknown[] = [
    ctx.query?.id,
    ctx.query?.organizationId,
    ctx.body?.invitationId,
    ctx.body?.organizationId,
  ]
  if (ids.some((id) => id != null && !idSchema.safeParse(id).success))
    throw new APIError("BAD_REQUEST", { message: "That id is not valid." })
})

/**
 * Better Auth owns users, sessions, workspaces (organizations), memberships
 * and invitations. Without a database they are kept in memory.
 */
export function createAuth(
  config: Config,
  mailer: Mailer,
  onWorkspaceDeleted: (workspaceId: string) => Promise<void>,
  database?: Database
) {
  const tables = {
    user: [],
    session: [],
    account: [],
    verification: [],
    organization: [],
    member: [],
    invitation: [],
  }
  const socialPolicy = {
    // The rule for passwords below: no session for an unconfirmed address.
    requireEmailVerification: Boolean(config.smtp),
    // A provider's photo is a remote address, see inlineImage.
    mapProfileToUser: () => ({ image: undefined }),
  }
  const { google, github } = config.social ?? {}
  const auth = betterAuth({
    appName: "TrueTeams",
    baseURL: config.apiUrl,
    basePath: "/api/auth",
    secret: config.secret,
    database: database
      ? prismaAdapter(database, { provider: "postgresql" })
      : memoryAdapter(tables),
    trustedOrigins: [config.appUrl],
    rateLimit: {
      enabled: true,
      customRules: {
        // Verification mail is a spam vector; five a minute per address is
        // plenty beside the resend button's own cooldown.
        "/send-verification-email": { window: 60, max: 5 },
      },
    },
    hooks: { before: checkInput },
    advanced: {
      ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] },
      database: { generateId: () => randomUUID() },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      // Without a mail server nobody could verify, so development skips it.
      requireEmailVerification: Boolean(config.smtp),
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        mailer.send({
          to: user.email,
          subject: "Reset your TrueTeams password",
          text:
            "Use this link to choose a new password:\n" +
            url +
            "\n\nIf you did not ask for this, ignore this email.",
        })
      },
    },
    socialProviders: {
      ...(google ? { google: { ...google, ...socialPolicy } } : {}),
      ...(github ? { github: { ...github, ...socialPolicy } } : {}),
    },
    emailVerification: {
      sendOnSignUp: Boolean(config.smtp),
      // An unverified account whose first link expired gets a fresh one by
      // trying to sign in; without this it could never get in at all.
      sendOnSignIn: Boolean(config.smtp),
      // One hour, stated rather than inherited so the mail text stays true.
      expiresIn: 60 * 60,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => {
        mailer.send({
          to: user.email,
          subject: "Confirm your TrueTeams email",
          text:
            "Confirm your email address:\n" +
            url +
            "\n\nThe link works for one hour. If it expires, sign in again" +
            " or use the resend button and a new link will be sent." +
            "\n\nIf you did not create this account, ignore this email.",
        })
      },
    },
    plugins: [
      organization({
        ac: access,
        roles,
        creatorRole: "owner",
        cancelPendingInvitationsOnReInvite: true,
        requireEmailVerificationOnInvitation: Boolean(config.smtp),
        sendInvitationEmail: async (data) => {
          mailer.send({
            to: data.email,
            subject: "You are invited to a TrueTeams workspace",
            text:
              data.inviter.user.name +
              " invited you to " +
              data.organization.name +
              ":\n" +
              config.appUrl +
              "/accept-invitation?id=" +
              encodeURIComponent(data.id),
          })
        },
        organizationHooks: {
          // A half-failed accept leaves the invitation pending. The database
          // refuses a second membership; this says so in plain words.
          beforeAcceptInvitation: async ({ organization, user }) => {
            if (await isMember(organization.id, user.id))
              throw new APIError("BAD_REQUEST", {
                message: "You are already a member of this workspace.",
              })
          },
          afterDeleteOrganization: async (data) => {
            await onWorkspaceDeleted(data.organization.id)
          },
        },
      }),
      invitationStatus(Boolean(config.smtp)),
    ],
  })
  // Declared after its use above: hooks only run once the instance exists.
  async function isMember(
    organizationId: string,
    userId: string
  ): Promise<boolean> {
    const { adapter } = await auth.$context
    const found = await adapter.findOne({
      model: "member",
      where: [
        { field: "organizationId", value: organizationId },
        { field: "userId", value: userId },
      ],
    })
    return Boolean(found)
  }
  return auth
}
export type Auth = ReturnType<typeof createAuth>
