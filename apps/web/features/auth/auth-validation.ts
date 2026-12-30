export type FieldName = "name" | "email" | "password" | "confirm"
export type FieldErrors = Partial<Record<FieldName, string | undefined>>

export const MIN_PASSWORD = 10

const messages = {
  name: "Enter your full name.",
  noEmail: "Enter your email address.",
  email: "Enter a full email address, like you@company.com.",
  noPassword: "Enter your password.",
  password: "Use at least 10 characters.",
  noConfirm: "Type the same password again.",
  confirm: "The passwords do not match.",
}

/** What is wrong with an address, or undefined. Any provider is accepted. */
export function emailError(email: string): string | undefined {
  if (!email.trim()) return messages.noEmail
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ? undefined
    : messages.email
}

/** Checks the fields a form shows. `newPassword` applies the length rule. */
export function validate(
  names: readonly FieldName[],
  value: (name: FieldName) => string,
  newPassword: boolean
): FieldErrors {
  const checks: Record<FieldName, () => string | undefined> = {
    name: () => (value("name").trim() ? undefined : messages.name),
    email: () => emailError(value("email")),
    password: () => {
      if (newPassword)
        return value("password").length < MIN_PASSWORD
          ? messages.password
          : undefined
      return value("password") ? undefined : messages.noPassword
    },
    confirm: () => {
      if (!value("confirm")) return messages.noConfirm
      return value("confirm") === value("password")
        ? undefined
        : messages.confirm
    },
  }
  const errors: FieldErrors = {}
  for (const name of names) {
    const error = checks[name]()
    if (error) errors[name] = error
  }
  return errors
}

const byCode: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD:
    "The email or password is not correct. Check both and try again.",
  USER_ALREADY_EXISTS:
    "An account already uses this email. Sign in, or reset your password.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    "An account already uses this email. Sign in, or reset your password.",
  INVALID_EMAIL: messages.email,
  PASSWORD_TOO_SHORT: messages.password,
  INVALID_TOKEN: "This reset link is not valid. Request a new one.",
  TOKEN_EXPIRED: "This reset link is not valid. Request a new one.",
}

/**
 * Why signing in with another service failed, from the address it came back
 * to: `error=social`, then the server's own reason. Undefined for any other
 * address, such as an expired confirmation link.
 */
export function socialFailure(
  search: string
): { title: string; text: string } | undefined {
  const errors = new URLSearchParams(search).getAll("error")
  if (!errors.includes("social")) return undefined
  if (errors.includes("email_not_verified"))
    return {
      title: "Confirm your email first",
      text: "We just sent you a new confirmation link. Open it, then sign in again.",
    }
  return {
    title: "Could not sign you in",
    text: errors.includes("account_not_linked")
      ? byCode.USER_ALREADY_EXISTS!
      : "Signing in with that service did not finish. Try again, or use your email instead.",
  }
}

/** Plain words for a failed account request. */
export function failureText(reason: unknown): string {
  if (!(reason instanceof Error)) return "Try again."
  const code = "code" in reason ? reason.code : undefined
  return (typeof code === "string" && byCode[code]) || reason.message
}
