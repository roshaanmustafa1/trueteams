// Sign-in with Google and GitHub. GitHub's own servers are replaced by the
// answers below, so nothing here proves that real credentials work.
import assert from "node:assert/strict"
import { after, before, test } from "node:test"
import {
  featuresResponseSchema,
  socialSignInSchema,
} from "@trueteams/api-contracts"
import { createApp } from "../dist/app.js"
import { loadConfig } from "../dist/config.js"
import { createJobQueue } from "../dist/jobs/queue.js"

const APP = "http://localhost:3000"
const FAILED = APP + "/sign-in?error=social"
const password = "correct-horse-battery"
const env = {
  AUTH_SECRET: "test-secret-for-social-tests-0123456789abcdef",
  APP_URL: APP,
  API_URL: "http://localhost:4000",
  SMTP_HOST: "smtp.example.com",
  SMTP_USER: "do-not-reply@example.com",
  SMTP_PASSWORD: "not-a-real-password",
  // Each request comes from its own address, so no rate limit is met.
  API_TRUST_PROXY: "1",
}
const clients = {
  GOOGLE_CLIENT_ID: "google-test-id",
  GOOGLE_CLIENT_SECRET: "google-test-secret",
  GITHUB_CLIENT_ID: "github-test-id",
  GITHUB_CLIENT_SECRET: "github-test-secret",
}
const mails = []
const apps = []
const realFetch = globalThis.fetch
let on
let off
let requests = 0
/** Who GitHub says is signing in. */
let person

async function start(extra) {
  const app = await createApp(loadConfig({ ...env, ...extra }), {
    jobs: createJobQueue(),
    mailer: { send: (mail) => mails.push(mail) },
  })
  apps.push(app)
  await app.listen(0, "127.0.0.1")
  return "http://127.0.0.1:" + app.getHttpServer().address().port
}

before(async () => {
  on = await start(clients)
  off = await start({})
  globalThis.fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input))
    if (url.hostname === "127.0.0.1") return realFetch(input, init)
    const answers = {
      "github.com/login/oauth/access_token": {
        access_token: "fake-token",
        token_type: "bearer",
        scope: "read:user,user:email",
      },
      "api.github.com/user": {
        id: person?.id,
        login: "tester",
        name: "Test Person",
        email: person?.email,
        avatar_url: "https://avatars.example.com/1.png",
      },
      "api.github.com/user/emails": [
        { email: person?.email, primary: true, verified: person?.verified },
      ],
    }
    const answer = answers[url.hostname + url.pathname]
    if (!answer) throw new Error("unexpected request to " + url.hostname)
    return Response.json(answer)
  }
})
after(async () => {
  globalThis.fetch = realFetch
  await Promise.all(apps.map((app) => app.close()))
})

async function call(base, method, path, body, cookie) {
  const res = await fetch(base + path, {
    method,
    headers: {
      origin: APP,
      "x-forwarded-for": "10.9.0." + ++requests,
      ...(body ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  })
  const text = await res.text()
  let data = text
  try {
    data = JSON.parse(text)
  } catch {}
  return {
    status: res.status,
    data,
    location: res.headers.get("location"),
    cookie: res.headers
      .getSetCookie()
      .map((value) => value.split(";")[0])
      .join("; "),
  }
}
const begin = (base, provider, more = {}) =>
  call(base, "POST", "/api/auth/sign-in/social", {
    provider,
    callbackURL: APP + "/",
    errorCallbackURL: FAILED,
    ...more,
  })

/** The whole round trip, as the browser makes it. */
async function signIn(who) {
  person = who
  const started = await begin(on, "github")
  assert.equal(started.status, 200, JSON.stringify(started.data))
  const state = new URL(started.data.url).searchParams.get("state")
  return call(
    on,
    "GET",
    "/api/auth/callback/github?code=fake&state=" + encodeURIComponent(state),
    undefined,
    started.cookie
  )
}
const signUp = (email) =>
  call(on, "POST", "/api/auth/sign-up/email", {
    name: "Email Person",
    email,
    password,
    callbackURL: APP + "/",
  })
const linkTo = (email) => {
  const mail = mails.filter((m) => m.to === email).at(-1)
  assert.ok(mail, "a confirmation mail was sent")
  const url = new URL(mail.text.match(/https?:\/\/\S+/)[0])
  return url.pathname + url.search
}
const session = async (cookie) =>
  (await call(on, "GET", "/api/auth/get-session", undefined, cookie)).data

test("a service is on only when both of its values are set", () => {
  assert.equal(loadConfig({}).social, undefined)
  assert.equal(
    loadConfig({ GOOGLE_CLIENT_ID: "id", GITHUB_CLIENT_SECRET: "s" }).social,
    undefined
  )
  assert.equal(
    loadConfig({ GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "" }).social,
    undefined
  )
  assert.deepEqual(
    loadConfig({ GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "s" }).social,
    { google: { clientId: "id", clientSecret: "s" } }
  )
})

test("the features answer says which services work", async () => {
  const features = async (base) =>
    featuresResponseSchema.parse(
      (await call(base, "GET", "/api/v1/features")).data
    ).social
  assert.deepEqual(await features(on), { google: true, github: true })
  assert.deepEqual(await features(off), { google: false, github: false })
  for (const provider of ["google", "github"])
    assert.equal((await begin(off, provider)).status, 404)
})

test("sign-in starts at the provider and returns to this API", async () => {
  for (const [provider, host] of [
    ["google", "accounts.google.com"],
    ["github", "github.com"],
  ]) {
    const started = await begin(on, provider)
    assert.equal(started.status, 200, JSON.stringify(started.data))
    const url = new URL(socialSignInSchema.parse(started.data).url)
    assert.equal(url.hostname, host)
    assert.equal(url.searchParams.get("client_id"), provider + "-test-id")
    assert.equal(
      url.searchParams.get("redirect_uri"),
      env.API_URL + "/api/auth/callback/" + provider
    )
    assert.ok(url.searchParams.get("state"))
    assert.ok(!url.href.includes("test-secret"), "the secret stays here")
  }
})

test("an address on another site is refused", async () => {
  for (const more of [
    { callbackURL: "https://evil.example.com/" },
    { errorCallbackURL: "https://evil.example.com/" },
  ]) {
    const refused = await begin(on, "google", more)
    assert.equal(refused.status, 403, JSON.stringify(refused.data))
    assert.equal(refused.data.url, undefined)
  }
})

test("only an https address is accepted as the next page", () => {
  const accepts = (url) =>
    socialSignInSchema.safeParse({ url, redirect: true }).success
  assert.equal(accepts("https://accounts.google.com/o"), true)
  assert.equal(accepts("javascript:alert(1)"), false)
  assert.equal(accepts("http://accounts.google.com/o"), false)
})

test("a new person gets an account, without the remote photo", async () => {
  const who = { id: 1, email: "new@example.com", verified: true }
  const back = await signIn(who)
  assert.equal(back.status, 302)
  assert.equal(back.location, APP + "/")
  const { user } = await session(back.cookie)
  assert.equal(user.email, who.email)
  assert.equal(user.emailVerified, true)
  assert.equal(user.image ?? null, null)
  const again = await session((await signIn(who)).cookie)
  assert.equal(again.user.id, user.id, "the same account the next time")
})

test("a confirmed account with the same email is joined", async () => {
  const email = "confirmed@example.com"
  await signUp(email)
  const confirmed = await call(on, "GET", linkTo(email))
  const before = await session(confirmed.cookie)
  const back = await signIn({ id: 2, email, verified: true })
  assert.equal(back.location, APP + "/")
  assert.equal((await session(back.cookie)).user.id, before.user.id)
})

test("no account is joined unless both sides confirmed the email", async () => {
  const refused = async (who) => {
    const back = await signIn(who)
    assert.equal(back.status, 302)
    assert.deepEqual(new URL(back.location).searchParams.getAll("error"), [
      "social",
      "account_not_linked",
    ])
    assert.ok(!back.cookie.includes("session_token"))
  }
  await signUp("waiting@example.com")
  await refused({ id: 3, email: "waiting@example.com", verified: true })
  await signUp("mine@example.com")
  await call(on, "GET", linkTo("mine@example.com"))
  await refused({ id: 4, email: "mine@example.com", verified: false })
})

test("an unconfirmed email from a provider gets no session", async () => {
  const email = "unconfirmed@example.com"
  const back = await signIn({ id: 5, email, verified: false })
  assert.match(back.location, /error=social&error=email_not_verified/)
  assert.ok(!back.cookie.includes("session_token"))
  linkTo(email)
})
