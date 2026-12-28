import assert from "node:assert/strict"
import { after, before, test } from "node:test"
import { createApp } from "../dist/app.js"
import { loadConfig } from "../dist/config.js"
import { createJobQueue } from "../dist/jobs/queue.js"

const APP = "http://localhost:3000"
const run = Date.now().toString(36)
const email = "verify." + run + "@example.com"
const password = "correct-horse-battery"
const mails = []
let app
let base

// SMTP settings present (the mailer itself is captured), so email
// verification is required exactly as in production.
before(async () => {
  const config = loadConfig({
    AUTH_SECRET: "test-secret-for-verification-tests-0123456789",
    APP_URL: APP,
    API_URL: "http://localhost:4000",
    SMTP_HOST: "smtp.example.com",
    SMTP_USER: "do-not-reply@example.com",
    SMTP_PASSWORD: "not-a-real-password",
  })
  app = await createApp(config, {
    jobs: createJobQueue(),
    mailer: { send: (mail) => mails.push(mail) },
  })
  await app.listen(0, "127.0.0.1")
  base = "http://127.0.0.1:" + app.getHttpServer().address().port
})
after(() => app?.close())

async function call(method, path, body, origin = APP) {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(body ? { "content-type": "application/json" } : {}),
      ...(origin ? { origin } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  })
  const text = await res.text()
  let data = text
  try {
    data = JSON.parse(text)
  } catch {}
  return { status: res.status, data, headers: res.headers }
}

const verificationMails = () =>
  mails.filter((m) => m.to === email && m.subject.includes("Confirm"))
const linkFrom = (mail) => mail.text.match(/https?:\/\/\S+/)[0]

test("unverified users can always get a fresh verification link", async () => {
  const signUp = await call("POST", "/api/auth/sign-up/email", {
    name: "Verify Me",
    email,
    password,
    callbackURL: APP + "/",
  })
  assert.equal(signUp.status, 200, JSON.stringify(signUp.data))
  assert.equal(signUp.data.token, null, "no session before verification")
  assert.equal(verificationMails().length, 1, "sign-up sends a link")
  assert.ok(
    linkFrom(verificationMails()[0]).includes(
      "callbackURL=" + encodeURIComponent(APP + "/")
    ),
    "link returns to the app, not the API host"
  )

  // Signing in while unverified is refused, but sends a fresh link
  // (sendOnSignIn) instead of leaving the account stranded.
  const signIn = await call("POST", "/api/auth/sign-in/email", {
    email,
    password,
    callbackURL: APP + "/",
  })
  assert.equal(signIn.status, 403)
  assert.match(signIn.data.message, /not verified/i)
  assert.equal(verificationMails().length, 2, "sign-in resends a link")

  // The resend endpoint answers the same for known and unknown addresses,
  // and refuses a callback on a site that is not trusted.
  const resend = await call("POST", "/api/auth/send-verification-email", {
    email,
    callbackURL: APP + "/",
  })
  assert.equal(resend.status, 200, JSON.stringify(resend.data))
  assert.equal(verificationMails().length, 3, "resend sends a link")
  const unknown = await call("POST", "/api/auth/send-verification-email", {
    email: "nobody." + run + "@example.com",
    callbackURL: APP + "/",
  })
  assert.equal(unknown.status, 200)
  assert.equal(verificationMails().length, 3, "no mail for unknown address")
  const untrusted = await call("POST", "/api/auth/send-verification-email", {
    email,
    callbackURL: "https://evil.example.com/",
  })
  assert.equal(untrusted.status, 403, "untrusted callback is refused")
  assert.equal(verificationMails().length, 3)

  // Following the newest link verifies and signs the person in.
  const url = new URL(linkFrom(verificationMails().at(-1)))
  const verify = await call("GET", url.pathname + url.search, undefined, null)
  assert.equal(verify.status, 302, JSON.stringify(verify.data))
  assert.equal(verify.headers.get("location"), APP + "/")
  assert.ok(
    (verify.headers.getSetCookie?.() ?? []).some((c) =>
      c.includes("session_token")
    ),
    "verification signs the person in"
  )

  const after = await call("POST", "/api/auth/sign-in/email", {
    email,
    password,
    callbackURL: APP + "/",
  })
  assert.equal(after.status, 200, JSON.stringify(after.data))
  assert.ok(after.data.token, "verified user can sign in")

  // A verified address gets no more verification mail.
  const again = await call("POST", "/api/auth/send-verification-email", {
    email,
    callbackURL: APP + "/",
  })
  assert.equal(again.status, 200)
  assert.equal(verificationMails().length, 3)
})

test("verification resends are rate limited", async () => {
  let limited = false
  for (let i = 0; i < 6 && !limited; i++) {
    const res = await call("POST", "/api/auth/send-verification-email", {
      email: "flood." + run + "@example.com",
      callbackURL: APP + "/",
    })
    limited = res.status === 429
  }
  assert.ok(limited, "repeated resends hit the rate limit")
})
