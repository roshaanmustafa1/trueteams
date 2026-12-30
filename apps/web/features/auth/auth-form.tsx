"use client"

import Link from "next/link"
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react"
import { Button } from "@/components/ui/button"
import { Notice, type NoticeTone } from "@/components/ui/notice"
import {
  authStatusSchema,
  featuresResponseSchema,
  sessionSchema,
  signInSchema,
  signUpSchema,
  socialSignInSchema,
} from "@trueteams/api-contracts"
import {
  ApiRequestError,
  connected,
  nextPath,
  requestJson,
} from "../api/client"
import { AuthField } from "./auth-field"
import {
  emailError,
  failureText,
  socialFailure,
  validate,
  type FieldErrors,
  type FieldName,
} from "./auth-validation"
import { SocialButtons, type SocialProvider } from "./social-buttons"
import { useTranslation } from "react-i18next"

export type AuthMode = "sign-in" | "sign-up" | "forgot" | "reset"

const fields: Record<
  FieldName,
  {
    label: string
    type: string
    autoComplete: string
    placeholder: string
    hint?: string
  }
> = {
  name: {
    label: "Full name",
    type: "text",
    autoComplete: "name",
    placeholder: "Your name",
  },
  email: {
    label: "Email",
    type: "email",
    autoComplete: "email",
    placeholder: "you@company.com",
  },
  password: {
    label: "Password",
    type: "password",
    autoComplete: "new-password",
    placeholder: "••••••••••",
    hint: "At least 10 characters.",
  },
  confirm: {
    label: "Confirm password",
    type: "password",
    autoComplete: "new-password",
    placeholder: "••••••••••",
  },
}

const modes: Record<
  AuthMode,
  {
    fields: FieldName[]
    submit: string
    /** The button while the request runs. */
    pending: string
    /** Heads the message when the request fails. */
    failed: string
    result: string
  }
> = {
  "sign-in": {
    fields: ["email", "password"],
    submit: "Sign in",
    pending: "Signing in…",
    failed: "Could not sign you in",
    result: "Sign-in is not connected yet, so you were not signed in.",
  },
  "sign-up": {
    fields: ["name", "email", "password", "confirm"],
    submit: "Create account",
    pending: "Creating your account…",
    failed: "Could not create your account",
    result: "Sign-up is not connected yet, so no account was created.",
  },
  forgot: {
    fields: ["email"],
    submit: "Send reset link",
    pending: "Sending the link…",
    failed: "Could not send the link",
    result: "Email is not connected yet, so no link was sent.",
  },
  reset: {
    fields: ["password", "confirm"],
    submit: "Save new password",
    pending: "Saving your password…",
    failed: "Could not save your password",
    result: "Password reset is not connected yet, so nothing changed.",
  },
}

/**
 * Where a verification link lands. The sign-in page checks for the session
 * the verification created and continues to the original destination, or
 * asks the person to sign in if no session arrived with the redirect.
 */
function verificationCallback() {
  return (
    location.origin +
    "/sign-in?confirmed=1&next=" +
    encodeURIComponent(nextPath())
  )
}

/**
 * Asks for the service's sign-in page and opens it. False when this server
 * has not been set up for that service.
 */
async function openProvider(provider: SocialProvider): Promise<boolean> {
  const server = await requestJson("/api/v1/features", featuresResponseSchema)
  if (!server.social[provider]) return false
  const next = nextPath()
  const { url } = await requestJson(
    "/api/auth/sign-in/social",
    socialSignInSchema,
    {
      body: {
        provider,
        callbackURL: location.origin + next,
        // Keeps an invitation's destination for the next attempt.
        errorCallbackURL:
          location.origin +
          "/sign-in?error=social" +
          (next === "/" ? "" : "&next=" + encodeURIComponent(next)),
      },
    }
  )
  location.assign(url)
  return true
}

type Message = {
  tone: NoticeTone
  title?: string
  text: string
  values?: Record<string, string>
}

/**
 * Sends one account form and returns what to tell the person, or nothing when
 * the browser is already on its way to the next page.
 */
async function submitAccount(
  mode: AuthMode,
  form: FormData
): Promise<Message | undefined> {
  const value = (name: string) => String(form.get(name) ?? "")
  const email = value("email")
  const password = value("password")
  if (mode === "forgot") {
    const server = await requestJson("/api/v1/features", featuresResponseSchema)
    if (!server.email)
      throw new Error(
        "This server cannot send email yet, so no link was sent. Contact your administrator."
      )
    await requestJson("/api/auth/request-password-reset", authStatusSchema, {
      body: { email, redirectTo: location.origin + "/reset-password" },
    })
    return {
      tone: "success",
      title: "Check your email",
      text: "If an account uses that email, a reset link is on its way.",
    }
  }
  if (mode === "reset") {
    const token = new URLSearchParams(location.search).get("token")
    if (!token)
      throw new Error("This reset link is not valid. Request a new one.")
    await requestJson("/api/auth/reset-password", authStatusSchema, {
      body: { token, newPassword: password },
    })
    return {
      tone: "success",
      text: "Password saved. You can sign in with it now.",
    }
  }
  if (mode === "sign-in") {
    // The callback is where a fresh verification link lands the person;
    // without it the link would return them to the API host. It must be
    // this site's own origin or the API refuses it as untrusted.
    await requestJson("/api/auth/sign-in/email", signInSchema, {
      body: { email, password, callbackURL: verificationCallback() },
    })
    location.replace(nextPath())
    return
  }
  const created = await requestJson("/api/auth/sign-up/email", signUpSchema, {
    body: {
      name: value("name"),
      email,
      password,
      callbackURL: verificationCallback(),
    },
  })
  // No session means the address has to be confirmed first.
  if (!created.signedIn)
    // The server answers the same for a known address, so this must not
    // promise that a mail was sent.
    return {
      tone: "success",
      title: "Check your email",
      text: "If {{email}} is new here, a confirmation link is on its way. It works for one hour. Already have an account? Sign in instead.",
      values: { email },
    }
  location.replace(nextPath())
}

const unchanging = () => () => {}

/** The account forms. Without an API they are a preview that sends nothing. */
export function AuthForm({ mode }: { mode: AuthMode }) {
  const { t } = useTranslation()
  const config = modes[mode]
  const signIn = mode === "sign-in"
  const [errors, setErrors] = useState<FieldErrors>({})
  const [notice, setNotice] = useState<Message | null>(null)
  const [busy, setBusy] = useState(false)
  const [opening, setOpening] = useState<SocialProvider | null>(null)
  // Two submits can land before the disabled button is drawn.
  const sending = useRef(false)
  const [done, setDone] = useState(false)
  // Set when the account exists but its address is not confirmed yet, so
  // the resend button knows where the new link goes.
  const [unverifiedEmail, setUnverifiedEmail] = useState("")
  const [resending, setResending] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  // A verification link that expired lands back here with ?error=... .
  const linkError = useSyncExternalStore(
    unchanging,
    () => new URLSearchParams(location.search).get("error") ?? "",
    () => ""
  )
  const search = useSyncExternalStore(
    unchanging,
    () => location.search,
    () => ""
  )
  const socialError = signIn ? socialFailure(search) : undefined
  // Going back from the service's page can restore this one as it was left.
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => {
      if (!event.persisted) return
      sending.current = false
      setBusy(false)
      setOpening(null)
    }
    addEventListener("pageshow", restore)
    return () => removeEventListener("pageshow", restore)
  }, [])
  const confirmed = useSyncExternalStore(
    unchanging,
    () => new URLSearchParams(location.search).get("confirmed") === "1",
    () => false
  )
  const linkExpired = signIn && Boolean(linkError) && !socialError
  // An expired link comes back with both parameters; it confirmed nothing.
  const returning = connected && signIn && confirmed && !linkError
  const [checked, setChecked] = useState(false)
  useEffect(() => {
    if (!returning) return
    let live = true
    const ask = () => {
      if (!live) return
      setChecked(true)
      setNotice({
        tone: "success",
        text: "Email confirmed. Sign in to continue.",
      })
    }
    requestJson("/api/auth/get-session", sessionSchema)
      .then((session) => {
        if (live && session) location.replace(nextPath())
        else ask()
      })
      .catch(ask)
    return () => {
      live = false
    }
  }, [returning])
  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown(cooldown - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])
  const missingToken = useSyncExternalStore(
    unchanging,
    () => !new URLSearchParams(location.search).get("token"),
    () => false
  )
  function fail(title: string, reason: unknown) {
    setNotice({ tone: "error", title, text: failureText(reason) })
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending.current) return
    const element = event.currentTarget
    const form = new FormData(element)
    const found = validate(
      config.fields,
      (name) => String(form.get(name) ?? ""),
      !signIn
    )
    setErrors(found)
    setNotice(null)
    const first = config.fields.find((name) => found[name])
    if (first) {
      element.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus()
      return
    }
    if (!connected) {
      setNotice({ tone: "info", text: config.result })
      element.reset()
      return
    }
    sending.current = true
    setBusy(true)
    try {
      const outcome = await submitAccount(mode, form)
      // Stays busy: the page is being replaced.
      if (!outcome) return
      setNotice(outcome)
      if (mode === "sign-up") {
        setUnverifiedEmail(String(form.get("email") ?? ""))
        // The sign-up mail just went out; do not offer an instant resend.
        setCooldown(60)
      }
      if (mode === "forgot") element.reset()
      if (mode === "reset") setDone(true)
    } catch (reason) {
      const notVerified =
        reason instanceof ApiRequestError &&
        reason.status === 403 &&
        /not verified/i.test(reason.message)
      if (notVerified) {
        // Signing in already sent a fresh link; the button is the fallback
        // if that mail does not arrive.
        setUnverifiedEmail(String(form.get("email") ?? ""))
        setCooldown(60)
        setNotice({
          tone: "warning",
          title: "Confirm your email first",
          text: "We just sent you a new confirmation link. Open it, then sign in again.",
        })
      } else {
        fail(config.failed, reason)
      }
    }
    sending.current = false
    setBusy(false)
  }
  async function chooseProvider(provider: SocialProvider, name: string) {
    if (sending.current) return
    sending.current = true
    setErrors({})
    setNotice(null)
    setOpening(provider)
    try {
      // Stays busy: the page is being replaced.
      if (connected && (await openProvider(provider))) return
      setNotice({
        tone: "info",
        text: "{{provider}} sign-in is not set up yet. Use your email instead.",
        values: { provider: name },
      })
    } catch (reason) {
      fail("Could not sign you in", reason)
    }
    sending.current = false
    setOpening(null)
  }
  async function resendVerification() {
    const field = document.querySelector<HTMLInputElement>('[name="email"]')
    const email = unverifiedEmail || field?.value || ""
    const problem = emailError(email)
    if (problem) {
      setErrors({ email: problem })
      field?.focus()
      return
    }
    setResending(true)
    setNotice(null)
    try {
      await requestJson("/api/auth/send-verification-email", authStatusSchema, {
        body: { email, callbackURL: verificationCallback() },
      })
      setUnverifiedEmail(email)
      setNotice({
        tone: "success",
        title: "Check your email",
        text: "If that address still needs confirming, a new link is on its way.",
      })
      setCooldown(60)
    } catch (reason) {
      fail("Could not send the link", reason)
      if (reason instanceof ApiRequestError && reason.status === 429)
        setCooldown(60)
    }
    setResending(false)
  }
  const message = notice && (
    <Notice
      tone={notice.tone}
      title={notice.title && t(notice.title)}
      className="sm:col-span-2"
    >
      {t(notice.text, { ...notice.values })}
    </Notice>
  )
  const resend = (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className="h-[3.25rem] w-full rounded-full text-base font-semibold sm:col-span-2"
      loading={resending}
      disabled={cooldown > 0}
      onClick={resendVerification}
    >
      {resending
        ? t("Sending...")
        : cooldown > 0
          ? t("Resend in {{seconds}}s", { seconds: cooldown })
          : t("Resend verification email")}
    </Button>
  )
  if (connected && mode === "reset" && missingToken)
    return (
      <Notice tone="error">
        {t("This reset link is not valid. Request a new one.")}
      </Notice>
    )
  if (done)
    return (
      <div className="space-y-4 text-sm">
        {message}
        <Link
          href="/sign-in"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          {t("Sign in")}
        </Link>
      </div>
    )
  if (mode === "sign-up" && unverifiedEmail)
    return (
      <div className="space-y-4">
        {message}
        {resend}
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="w-full"
          onClick={() => {
            setUnverifiedEmail("")
            setNotice(null)
          }}
        >
          {t("Use a different email")}
        </Button>
      </div>
    )
  return (
    // noValidate: the messages below replace the browser's own bubbles.
    // post keeps passwords out of the address bar if scripts have not loaded.
    <form
      method="post"
      noValidate
      aria-busy={busy}
      onSubmit={submit}
      className="grid gap-x-3 gap-y-5 sm:grid-cols-2"
    >
      {!connected && (
        <Notice tone="info" className="sm:col-span-2">
          {t("Preview only: nothing you type here is sent or saved yet.")}
        </Notice>
      )}
      {config.fields.map((name) => {
        const field = fields[name]
        const password = field.type === "password"
        return (
          <AuthField
            key={name}
            name={name}
            label={field.label}
            type={field.type}
            placeholder={field.placeholder}
            autoComplete={
              signIn && password ? "current-password" : field.autoComplete
            }
            hint={signIn ? undefined : field.hint}
            error={errors[name]}
            maxLength={password && !signIn ? 128 : undefined}
            readOnly={busy}
            // The two new-password boxes share a row to keep the form short.
            className={
              mode === "sign-up" && password ? undefined : "sm:col-span-2"
            }
            onEdit={() => {
              // Editing either password can settle a mismatch.
              setErrors({
                ...errors,
                [name]: undefined,
                ...(password && { confirm: undefined }),
              })
            }}
            aside={
              signIn &&
              password && (
                <Link
                  href="/forgot-password"
                  className="text-primary underline-offset-4 hover:underline"
                >
                  {t("Forgot password?")}
                </Link>
              )
            }
          />
        )
      })}
      {returning && !checked && (
        <Notice tone="loading" className="sm:col-span-2">
          {t("Confirming your email…")}
        </Notice>
      )}
      {message}
      {connected && socialError && !busy && !opening && !notice && (
        <Notice
          tone="warning"
          title={t(socialError.title)}
          className="sm:col-span-2"
        >
          {t(socialError.text)}
        </Notice>
      )}
      {connected && linkExpired && !unverifiedEmail && !notice && (
        <Notice tone="warning" className="sm:col-span-2">
          {t(
            "That confirmation link is no longer valid. Enter your email above and resend a new one."
          )}
        </Notice>
      )}
      <Button
        type="submit"
        size="lg"
        className="h-[3.25rem] w-full rounded-full text-base font-semibold shadow-[0_16px_28px_-10px_rgb(0_0_0/0.45)] sm:col-span-2 dark:bg-foreground dark:text-background dark:hover:bg-foreground/90"
        loading={busy}
        disabled={Boolean(opening)}
      >
        {t(busy ? config.pending : config.submit)}
      </Button>
      {connected && signIn && (unverifiedEmail || linkExpired) && resend}
      {(mode === "sign-in" || mode === "sign-up") && (
        <div className="pt-3 sm:col-span-2">
          <SocialButtons
            onChoose={chooseProvider}
            opening={opening}
            disabled={busy || Boolean(opening)}
          />
        </div>
      )}
    </form>
  )
}
