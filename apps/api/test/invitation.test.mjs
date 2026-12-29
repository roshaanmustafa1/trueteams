import assert from "node:assert/strict"
import { after, before, test } from "node:test"
import { createApp } from "../dist/app.js"
import { AUTH } from "../dist/common/guards.js"
import { loadConfig } from "../dist/config.js"
import { createJobQueue } from "../dist/jobs/queue.js"

const APP = "http://localhost:3000"
const database = process.env.TEST_DATABASE_URL
const run = "inv" + Date.now().toString(36)
let app
let base

before(async () => {
  const config = loadConfig({
    AUTH_SECRET: "test-only-secret-".repeat(3),
    // Lets each sign-up arrive from its own address, past the rate limit.
    API_TRUST_PROXY: "1",
    ...(database ? { DATABASE_URL: database } : {}),
  })
  app = await createApp(config, {
    jobs: createJobQueue(),
    mailer: { send: () => {} },
  })
  await app.listen(0, "127.0.0.1")
  base = "http://127.0.0.1:" + app.getHttpServer().address().port
})
after(() => app?.close())

async function call(who, method, path, body, ip = "10.0.0.1") {
  const res = await fetch(base + "/api/auth" + path, {
    method,
    headers: {
      origin: APP,
      "x-forwarded-for": ip,
      ...(body ? { "content-type": "application/json" } : {}),
      ...(who ? { cookie: who.cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  return {
    status: res.status,
    data: text ? JSON.parse(text) : null,
    cookies: res.headers.getSetCookie(),
  }
}
let people = 0
async function signUp(name) {
  const email = name + "." + run + "@example.com"
  const res = await call(
    null,
    "POST",
    "/sign-up/email",
    {
      name,
      email,
      password: "correct-horse-battery",
    },
    "10.0.1." + ++people
  )
  assert.equal(res.status, 200, JSON.stringify(res.data))
  return {
    id: res.data.user.id,
    email,
    cookie: res.cookies.map((c) => c.split(";")[0]).join("; "),
  }
}

test("invitations: states, duplicates and privacy", async () => {
  const owner = await signUp("owner")
  const outsider = await signUp("outsider")
  const org = await call(owner, "POST", "/organization/create", {
    name: "Invites",
    slug: run,
  })
  assert.equal(org.status, 200, JSON.stringify(org.data))
  const organizationId = org.data.id
  const invite = async (person) => {
    const res = await call(owner, "POST", "/organization/invite-member", {
      email: person.email,
      role: "member",
      organizationId,
    })
    assert.equal(res.status, 200, JSON.stringify(res.data))
    return res.data.id
  }
  const status = async (person, id) =>
    (await call(person, "GET", "/invitation-status?id=" + id)).data
  const accept = (person, id) =>
    call(person, "POST", "/organization/accept-invitation", {
      invitationId: id,
    })
  const memberships = async (person) => {
    const res = await call(
      owner,
      "GET",
      "/organization/list-members?organizationId=" + organizationId
    )
    return res.data.members.filter((m) => m.userId === person.id).length
  }

  const member = await signUp("member")
  const id = await invite(member)
  // What a new, invited person's dashboard asks first: both must answer, and
  // the empty list is what shows the first-workspace screen.
  const asked = Date.now()
  assert.ok((await call(member, "GET", "/get-session")).data.user)
  assert.deepEqual((await call(member, "GET", "/organization/list")).data, [])
  assert.ok(Date.now() - asked < 5000)
  const ready = await call(
    member,
    "GET",
    "/organization/get-invitation?id=" + id
  )
  assert.equal(ready.data.organizationName, "Invites")
  assert.equal(
    (await call(null, "GET", "/invitation-status?id=" + id)).status,
    401
  )
  assert.deepEqual(await status(outsider, id), { status: "wrong-account" })
  assert.deepEqual(await status(member, "nonsense"), { status: "invalid" })
  assert.equal((await status(member, id)).status, "pending")

  const both = await Promise.all([accept(member, id), accept(member, id)])
  assert.equal(both.filter((r) => r.status === 200).length, 1)
  assert.equal(await memberships(member), 1)
  assert.deepEqual(await status(member, id), {
    status: "accepted",
    member: true,
    organizationId,
  })
  const joined = await call(member, "GET", "/organization/list")
  assert.deepEqual(
    joined.data.map((o) => o.id),
    [organizationId]
  )
  const session = await call(member, "GET", "/get-session")
  assert.equal(session.data.session.activeOrganizationId, organizationId)

  // A half-failed accept leaves the invitation pending with a membership.
  const { adapter } = await (await app.get(AUTH)).$context
  const set = (invitation, update) =>
    adapter.update({
      model: "invitation",
      where: [{ field: "id", value: invitation }],
      update,
    })
  await set(id, { status: "pending" })
  assert.equal((await accept(member, id)).status, 400)
  assert.equal(await memberships(member), 1)

  const late = await signUp("late")
  const expired = await invite(late)
  await set(expired, { expiresAt: new Date(Date.now() - 1000) })
  assert.equal((await status(late, expired)).status, "expired")
  assert.ok((await accept(late, expired)).status >= 400)

  const revoked = await signUp("revoked")
  const canceled = await invite(revoked)
  await call(owner, "POST", "/organization/cancel-invitation", {
    invitationId: canceled,
  })
  assert.equal((await status(revoked, canceled)).status, "canceled")
  assert.ok((await accept(revoked, canceled)).status >= 400)

  const no = await signUp("no")
  const declined = await invite(no)
  await call(no, "POST", "/organization/reject-invitation", {
    invitationId: declined,
  })
  assert.equal((await status(no, declined)).status, "rejected")
  assert.ok((await accept(no, declined)).status >= 400)
  assert.equal(await memberships(no), 0)
})
