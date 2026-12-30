import assert from "node:assert/strict"
import { test } from "node:test"
import {
  emailError,
  failureText,
  socialFailure,
  validate,
  type FieldName,
} from "@/features/auth/auth-validation"
import { ApiRequestError } from "@/features/api/client"
import { messages } from "@/lib/i18n/messages"

const reader =
  (values: Partial<Record<FieldName, string>>) => (name: FieldName) =>
    values[name] ?? ""

test("an address from any provider is accepted", () => {
  for (const email of [
    "a@gmail.com",
    "a@outlook.com",
    "first.last+tag@mail.company.co.uk",
  ])
    assert.equal(emailError(email), undefined, email)
  for (const email of ["", " ", "a", "a@b", "a b@c.com", "@c.com"])
    assert.ok(emailError(email), email)
})

test("every empty or wrong field gets its own message", () => {
  const names: FieldName[] = ["name", "email", "password", "confirm"]
  const empty = validate(names, reader({}), true)
  assert.deepEqual(Object.keys(empty), names)
  for (const text of Object.values(empty))
    assert.ok(text && messages[text], text)
  const good = {
    name: "A",
    email: "a@b.com",
    password: "0123456789",
    confirm: "0123456789",
  }
  assert.deepEqual(validate(names, reader(good), true), {})
  assert.deepEqual(
    Object.keys(validate(names, reader({ ...good, confirm: "other" }), true)),
    ["confirm"]
  )
})

test("signing in does not apply the new password length", () => {
  const read = reader({ email: "a@b.com", password: "short" })
  assert.deepEqual(validate(["email", "password"], read, false), {})
  assert.ok(validate(["password"], read, true).password)
})

test("known refusals are explained and translated, others kept", () => {
  for (const code of [
    "INVALID_EMAIL_OR_PASSWORD",
    "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
    "INVALID_TOKEN",
  ]) {
    const text = failureText(new ApiRequestError("raw", 400, { code }))
    assert.notEqual(text, "raw")
    assert.ok(messages[text], text)
  }
  assert.equal(failureText(new ApiRequestError("As sent", 400)), "As sent")
  assert.equal(failureText(null), "Try again.")
})

test("a failed sign-in with another service is told apart from a stale link", () => {
  assert.equal(socialFailure(""), undefined)
  assert.equal(socialFailure("?error=TOKEN_EXPIRED&confirmed=1"), undefined)
  const text = (reason: string) => {
    const failure = socialFailure("?error=social" + reason)
    assert.ok(failure)
    assert.ok(messages[failure.title], failure.title)
    assert.ok(messages[failure.text], failure.text)
    return failure.text
  }
  assert.match(text("&error=account_not_linked"), /already uses this email/)
  assert.match(text("&error=email_not_verified"), /confirmation link/)
  assert.match(text("&next=%2Fa&error=access_denied"), /did not finish/)
  assert.match(text(""), /did not finish/)
})
