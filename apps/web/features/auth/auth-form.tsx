"use client"

import { FormError } from "@/components/ui/form-error"
import { Eye, EyeOff } from "lucide-react"
import Link from "next/link"
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import {
  authStatusSchema,
  featuresResponseSchema,
  sessionSchema,
  signInSchema,
  signUpSchema,
} from "@trueteams/api-contracts"
import {
  ApiRequestError,
  connected,
  nextPath,
  requestJson,
} from "../api/client"
import { SocialButtons } from "./social-buttons"
import { useTranslation } from "react-i18next"

type FieldName = "name" | "email" | "password" | "confirm"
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
  { fields: FieldName[]; submit: string; result: string }
> = {
  "sign-in": {
    fields: ["email", "password"],
    submit: "Sign in",
    result: "Sign-in is not connected yet, so you were not signed in.",
  },
  "sign-up": {
    fields: ["name", "email", "password", "confirm"],
    submit: "Create account",
    result: "Sign-up is not connected yet, so no account was created.",
  },
  forgot: {
    fields: ["email"],
    submit: "Send reset link",
    result: "Email is not connected yet, so no link was sent.",
  },
  reset: {
    fields: ["password", "confirm"],
    submit: "Save new password",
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

/** Sends one account form and returns what to tell the person. */
async function submitAccount(mode: AuthMode, form: FormData) {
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
      message: "If an account uses that email, a reset link is on its way.",
    }
  }
  if (mode === "reset") {
    const token = new URLSearchParams(location.search).get("token")
    if (!token)
      throw new Error("This reset link is not valid. Request a new one.")
    await requestJson("/api/auth/reset-password", authStatusSchema, {
      body: { token, newPassword: password },
    })
    return { message: "Password saved. You can sign in with it now." }
  }
  if (mode === "sign-in") {
    // The callback is where a fresh verification link lands the person;
    // without it the link would return them to the API host. It must be
    // this site's own origin or the API refuses it as untrusted.
    await requestJson("/api/auth/sign-in/email", signInSchema, {
      body: { email, password, callbackURL: verificationCallback() },
    })
    location.replace(nextPath())
    return { message: "Signed in." }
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
    return {
      message: "Check your email and follow the link to confirm your address.",
      unverifiedEmail: email,
    }
  location.replace(nextPath())
  return { message: "Account created." }
}

const unchanging = () => () => {}

/** The account forms. Without an API they are a preview that sends nothing. */
export function AuthForm({ mode }: { mode: AuthMode }) {
  const { t } = useTranslation()
  const config = modes[mode]
  const signIn = mode === "sign-in"
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState("")
  const [result, setResult] = useState("")
  const [busy, setBusy] = useState(false)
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
  const confirmed = useSyncExternalStore(
    unchanging,
    () => new URLSearchParams(location.search).get("confirmed") === "1",
    () => false
  )
  useEffect(() => {
    if (!connected || mode !== "sign-in" || !confirmed) return
    let live = true
    requestJson("/api/auth/get-session", sessionSchema)
      .then((session) => {
        if (!live) return
        if (session) location.replace(nextPath())
        else setResult("Email confirmed. Sign in to continue.")
      })
      .catch(() => {
        if (live) setResult("Email confirmed. Sign in to continue.")
      })
    return () => {
      live = false
    }
  }, [confirmed, mode])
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
  const mismatchText = "The passwords do not match."
  const mismatched = error === mismatchText
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const element = event.currentTarget
    const form = new FormData(element)
    const mismatch =
      config.fields.includes("confirm") &&
      form.get("password") !== form.get("confirm")
    setError(mismatch ? mismatchText : "")
    setResult("")
    if (mismatch) {
      element.querySelector<HTMLInputElement>('[name="confirm"]')?.focus()
      return
    }
    if (!connected) {
      setResult(config.result)
      element.reset()
      return
    }
    setBusy(true)
    try {
      const outcome = await submitAccount(mode, form)
      setResult(outcome.message)
      if (outcome.unverifiedEmail) {
        setUnverifiedEmail(outcome.unverifiedEmail)
        // The sign-up mail just went out; do not offer an instant resend.
        setCooldown(60)
      }
      if (mode === "forgot" || mode === "reset") element.reset()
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
        setError(
          "Your email is not confirmed yet. A new confirmation link was " +
            "just sent; check your inbox, then sign in again."
        )
      } else {
        setError(reason instanceof Error ? reason.message : "Try again.")
      }
    }
    setBusy(false)
  }
  async function resendVerification() {
    const email =
      unverifiedEmail ||
      document.querySelector<HTMLInputElement>('[name="email"]')?.value ||
      ""
    if (!email) {
      setError("Enter your email above, then resend the confirmation link.")
      document.querySelector<HTMLInputElement>('[name="email"]')?.focus()
      return
    }
    setResending(true)
    setError("")
    try {
      await requestJson("/api/auth/send-verification-email", authStatusSchema, {
        body: { email, callbackURL: verificationCallback() },
      })
      setUnverifiedEmail(email)
      setResult(
        "If that address still needs confirming, a new link is on its way."
      )
      setCooldown(60)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Try again.")
      if (reason instanceof ApiRequestError && reason.status === 429)
        setCooldown(60)
    }
    setResending(false)
  }
  if (connected && mode === "reset" && missingToken)
    return (
      <FormError>
        {t("This reset link is not valid. Request a new one.")}
      </FormError>
    )
  if (done)
    return (
      <div className="space-y-3 text-sm">
        <p role="status">{t(result)}</p>
        <Link
          href="/sign-in"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          {t("Sign in")}
        </Link>
      </div>
    )
  return (
    // post keeps passwords out of the address bar if scripts have not loaded.
    <form
      method="post"
      onSubmit={submit}
      className="grid gap-x-3 gap-y-5 sm:grid-cols-2"
    >
      {!connected && (
        <p className="rounded-md bg-muted p-3 text-sm text-muted-foreground sm:col-span-2">
          {t("Preview only: nothing you type here is sent or saved yet.")}
        </p>
      )}
      {config.fields.map((name) => {
        const field = fields[name]
        const password = field.type === "password"
        const hint = signIn ? undefined : field.hint
        return (
          <div
            key={name}
            // The two new-password boxes share a row to keep the form short.
            className={cn(
              "min-w-0 space-y-2",
              !(mode === "sign-up" && password) && "sm:col-span-2"
            )}
          >
            <div className="flex items-center justify-between gap-3 text-sm">
              <label htmlFor={name} className="font-medium">
                {t(field.label)}
              </label>
              {signIn && name === "password" && (
                <Link
                  href="/forgot-password"
                  className="text-primary underline-offset-4 hover:underline"
                >
                  {t("Forgot password?")}
                </Link>
              )}
            </div>
            <div className="relative">
              <Input
                id={name}
                name={name}
                required
                placeholder={field.placeholder && t(field.placeholder)}
                className={cn(
                  "h-[3.25rem] rounded-full border-border bg-card px-4 shadow-xs transition-[border-color,box-shadow] placeholder:text-muted-foreground/50 focus-visible:border-foreground/40 focus-visible:ring-4 focus-visible:ring-foreground/10 focus-visible:ring-offset-0",
                  password && "pe-12"
                )}
                type={password && visible ? "text" : field.type}
                autoComplete={
                  signIn && password ? "current-password" : field.autoComplete
                }
                aria-describedby={
                  name === "confirm" && mismatched
                    ? "form-error"
                    : hint
                      ? name + "-hint"
                      : undefined
                }
                aria-invalid={
                  name === "confirm" && mismatched ? true : undefined
                }
                {...(password && !signIn
                  ? { minLength: 10, maxLength: 128 }
                  : {})}
              />
              {password && (
                <button
                  type="button"
                  aria-label={t("Show password")}
                  aria-pressed={visible}
                  onClick={() => setVisible(!visible)}
                  className="absolute inset-y-0 end-0 grid w-12 cursor-pointer place-items-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-ring"
                >
                  {visible ? (
                    <EyeOff className="size-4" aria-hidden />
                  ) : (
                    <Eye className="size-4" aria-hidden />
                  )}
                </button>
              )}
            </div>
            {hint && (
              <p id={name + "-hint"} className="text-xs text-muted-foreground">
                {t(hint)}
              </p>
            )}
          </div>
        )
      })}
      {error && (
        <FormError id="form-error" className="sm:col-span-2">
          {t(error)}
        </FormError>
      )}
      <Button
        type="submit"
        size="lg"
        className="h-[3.25rem] w-full rounded-full bg-foreground text-base font-semibold text-background shadow-[0_16px_28px_-10px_rgb(0_0_0/0.45)] hover:bg-foreground/90 sm:col-span-2"
        disabled={busy}
      >
        {t(config.submit)}
      </Button>
      {(mode === "sign-in" || mode === "sign-up") && (
        <div className="pt-3 sm:col-span-2">
          <SocialButtons
            onChoose={(provider) => {
              setError("")
              setResult(
                t(
                  "{{provider}} sign-in is not set up yet. Use your email instead.",
                  { provider }
                )
              )
            }}
          />
        </div>
      )}
      <p
        role="status"
        className="text-sm text-muted-foreground empty:hidden sm:col-span-2"
      >
        {t(result)}
      </p>
      {connected &&
        (mode === "sign-in" || mode === "sign-up") &&
        (unverifiedEmail || linkError) && (
          <div className="space-y-3 sm:col-span-2">
            {linkError && !unverifiedEmail && (
              <FormError>
                {t(
                  "That confirmation link is no longer valid. Enter your " +
                    "email above and resend a new one."
                )}
              </FormError>
            )}
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="h-[3.25rem] w-full rounded-full text-base font-semibold"
              disabled={resending || cooldown > 0}
              onClick={resendVerification}
            >
              {resending
                ? t("Sending...")
                : cooldown > 0
                  ? t("Resend in {{seconds}}s", { seconds: cooldown })
                  : t("Resend verification email")}
            </Button>
          </div>
        )}
    </form>
  )
}
