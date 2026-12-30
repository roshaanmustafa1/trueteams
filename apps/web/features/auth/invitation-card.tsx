"use client"

import { Notice } from "@/components/ui/notice"
import { InvitationSkeleton } from "../dashboard/skeletons"
import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  invitationAnswerSchema,
  invitationDetailsSchema,
  invitationStatusSchema,
  organizationSchema,
  sessionSchema,
  type InvitationDetails,
  type InvitationStatus,
} from "@trueteams/api-contracts"
import { ApiRequestError, connected, requestJson } from "../api/client"
import { useTranslation } from "react-i18next"
import { useWatchdog } from "@/hooks/use-watchdog"

export function InvitationCard() {
  return connected ? <Invitation /> : <Preview />
}

function Preview() {
  const { t } = useTranslation()
  const [result, setResult] = useState("")
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {t(
          "Invitations are not connected yet, so this preview has no real workspace or sender."
        )}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="lg"
          onClick={() => setResult("Nothing was joined in this preview.")}
        >
          {t("Accept invitation")}
        </Button>
        <Button
          size="lg"
          variant="outline"
          onClick={() => setResult("Nothing was declined in this preview.")}
        >
          {t("Decline")}
        </Button>
      </div>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {t(result)}
      </p>
    </div>
  )
}

type Action = "accept-invitation" | "reject-invitation"

type State =
  | { kind: "loading" }
  | { kind: "signed-out" }
  | { kind: "ready"; details: InvitationDetails; error?: string }
  | { kind: "joining"; message: string }
  | { kind: "closed"; message: string; declined?: boolean }
  | { kind: "failed"; message: string }

const closed: Record<InvitationStatus["status"], string> = {
  invalid:
    "This invitation link is not valid. Check the link or ask for a new invitation.",
  "wrong-account":
    "This invitation was sent to a different email address. Sign in with the invited email to accept it.",
  unverified:
    "Confirm your email address first. Sign in again to get a new confirmation link.",
  expired:
    "This invitation has expired. Ask the person who invited you to send a new one.",
  canceled:
    "This invitation was withdrawn. Ask a workspace admin for a new one.",
  rejected: "Invitation declined.",
  accepted:
    "This invitation has already been used. Ask a workspace admin for a new one.",
  // Still pending, yet refused: the person who sent it has left.
  pending:
    "This invitation can no longer be used. Ask a workspace admin for a new one.",
}

const reason = (error: unknown) =>
  error instanceof Error ? error.message : "Try again."

const statusOf = (id: string) =>
  requestJson(
    "/api/auth/invitation-status?id=" + encodeURIComponent(id),
    invitationStatusSchema
  )

const open = (organizationId: string) =>
  location.replace("/?workspace=" + encodeURIComponent(organizationId))

/** A status that settles the page, opening the workspace for a member. */
async function settle({
  status,
  member,
  organizationId,
}: InvitationStatus): Promise<State> {
  if (member && organizationId) {
    // The address picks the workspace, so a failure here changes nothing seen.
    await requestJson("/api/auth/organization/set-active", organizationSchema, {
      body: { organizationId },
    }).catch(() => {})
    open(organizationId)
    return {
      kind: "joining",
      message: "You are already a member. Opening the workspace…",
    }
  }
  return { kind: "closed", message: closed[status] }
}

async function load(id: string): Promise<State> {
  try {
    if (!(await requestJson("/api/auth/get-session", sessionSchema)))
      return { kind: "signed-out" }
    try {
      const details = await requestJson(
        "/api/auth/organization/get-invitation?id=" + encodeURIComponent(id),
        invitationDetailsSchema
      )
      return { kind: "ready", details }
    } catch (error) {
      const status = error instanceof ApiRequestError ? error.status : 0
      if (status === 401) return { kind: "signed-out" }
      // A network or server fault says nothing about the invitation.
      if (status === 0 || status === 429 || status >= 500) throw error
      return await settle(await statusOf(id))
    }
  } catch (error) {
    return { kind: "failed", message: reason(error) }
  }
}

function Invitation() {
  const { t } = useTranslation()
  const [id, setId] = useState("")
  const [state, setState] = useState<State>({ kind: "loading" })
  const [pending, setPending] = useState<Action | null>(null)
  // Two clicks can land before the disabled button is drawn.
  const sending = useRef(false)
  const refresh = useCallback(async () => {
    const invitation =
      new URLSearchParams(location.search).get("id")?.trim() ?? ""
    const next = await load(invitation)
    setId(invitation)
    setState(next)
  }, [])
  const stuck = useCallback(
    () =>
      setState({
        kind: "failed",
        message:
          "The server took too long to respond. Check your connection and try again.",
      }),
    []
  )
  useWatchdog(state.kind === "loading", stuck)
  useEffect(() => {
    // State is only set after the requests answer.
    void Promise.resolve().then(refresh)
  }, [refresh])
  async function answer(details: InvitationDetails, action: Action) {
    if (sending.current) return
    sending.current = true
    setPending(action)
    setState({ kind: "ready", details })
    try {
      await requestJson(
        "/api/auth/organization/" + action,
        invitationAnswerSchema,
        {
          body: { invitationId: id },
        }
      )
      if (action === "accept-invitation") {
        setState({
          kind: "joining",
          message: "Invitation accepted. Opening the workspace…",
        })
        // Stays locked: the page is being replaced.
        return open(details.organizationId)
      }
      setState({
        kind: "closed",
        message: "Invitation declined.",
        declined: true,
      })
    } catch (error) {
      // The answer may have been saved even though the reply was lost, so
      // look before offering to send it again.
      try {
        const current = await statusOf(id)
        setState(
          current.status === "pending" && !current.member
            ? { kind: "ready", details, error: reason(error) }
            : await settle(current)
        )
      } catch {
        setState({ kind: "failed", message: reason(error) })
      }
    }
    sending.current = false
    setPending(null)
  }
  function retry() {
    sending.current = false
    setPending(null)
    setState({ kind: "loading" })
    void refresh()
  }
  if (state.kind === "signed-out") {
    const next = encodeURIComponent("/accept-invitation?id=" + id)
    return (
      <div className="space-y-3 text-sm">
        <p className="text-muted-foreground">
          {t(
            "Sign in or create an account with the invited email to continue."
          )}
        </p>
        <div className="flex gap-4 font-medium text-primary">
          <Link href={"/sign-in?next=" + next}>{t("Sign in")}</Link>
          <Link href={"/sign-up?next=" + next}>{t("Create account")}</Link>
        </div>
      </div>
    )
  }
  if (state.kind === "loading") return <InvitationSkeleton />
  if (state.kind === "joining")
    return <Notice tone="loading">{t(state.message)}</Notice>
  if (state.kind === "closed" || state.kind === "failed")
    return (
      <div className="space-y-4">
        <Notice
          tone={
            state.kind === "failed"
              ? "error"
              : state.declined
                ? "info"
                : "warning"
          }
        >
          {t(state.message)}
        </Notice>
        <div className="flex flex-wrap items-center gap-4">
          {state.kind === "failed" && (
            <Button size="lg" onClick={retry}>
              {t("Try again")}
            </Button>
          )}
          <Link
            href="/"
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            {t("Go to the dashboard")}
          </Link>
        </div>
      </div>
    )
  const { details, error } = state
  return (
    <div className="space-y-4">
      <p className="text-sm wrap-anywhere">
        {t("{{inviter}} invited {{email}} to", {
          inviter: details.inviterEmail,
          email: details.email,
        })}{" "}
        <strong>{details.organizationName}</strong>.
      </p>
      {error && (
        <Notice tone="error" title={t("Could not send your answer")}>
          {t(error)}
        </Notice>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          size="lg"
          loading={pending === "accept-invitation"}
          disabled={pending !== null}
          onClick={() => answer(details, "accept-invitation")}
        >
          {t(
            pending === "accept-invitation" ? "Joining…" : "Accept invitation"
          )}
        </Button>
        <Button
          size="lg"
          variant="outline"
          loading={pending === "reject-invitation"}
          disabled={pending !== null}
          onClick={() => answer(details, "reject-invitation")}
        >
          {t(pending === "reject-invitation" ? "Declining…" : "Decline")}
        </Button>
      </div>
    </div>
  )
}
