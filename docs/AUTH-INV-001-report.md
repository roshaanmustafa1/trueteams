# AUTH-INV-001: Invitation acceptance

Date: 29 December 2026. Base commit: `d31ba7d`. State: implemented locally, uncommitted, **not deployed, not resolved**.

## Root cause

**Not confirmed.** The production failure was not reproduced, and production was not contacted.

The invitation page shows its skeleton only while it has neither invitation details nor a message. From the code, that can happen when:

1. `get-session` or `get-invitation` never answers. Requests had no timeout. This is now fixed, but why the server would stall (database, Passenger) is unknown.
2. The page's JavaScript never runs, for example a chunk that fails to load after a deploy. The server-rendered HTML is the skeleton itself, so the document still returns 200. **This is not fixed by this change.**
3. `get-invitation` answers 200 with an empty body. Unlikely.

A successful Accept does not show this skeleton: it leaves for `/?workspace=<id>`. So the report "stuck after accepting" needs browser evidence.

To confirm on trueteams.net, open DevTools before reproducing, then record:

- Console errors.
- Network: any `/_next/static/` file that is not 200.
- Network: status and duration of `get-session`, `get-invitation` and `accept-invitation`; note any left "pending".
- API log lines for those paths, matched by `x-request-id`.

Remove cookies and invitation ids before sharing a capture.

## Fixes

| Problem found in the code                                                                            | Fix                                                                                                    |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| No request timeout                                                                                   | 20 s for reads, 60 s for writes and file downloads, with a clear message                               |
| Reopening an accepted invitation was a dead end                                                      | A member is sent to that workspace's Kanban board                                                      |
| Every refusal showed one vague message                                                               | Separate messages for invalid, expired, withdrawn, declined, used, wrong account and unconfirmed email |
| No retry or way back                                                                                 | "Try again" for network and server faults, "Go to the dashboard"                                       |
| A lost reply could lead to a second send                                                             | The page checks the invitation's state before offering Accept again; nothing is retried automatically  |
| A half-failed accept could later add a second membership (no unique constraint, no real transaction) | Accept is refused when the person is already a member                                                  |
| Switching between sign-in and sign-up dropped the invitation                                         | The footer links keep the destination                                                                  |
| Double click                                                                                         | Blocked while a request is in flight                                                                   |

Layout, colours, typography and components are unchanged. New text is translated into Arabic, German, Spanish and French (not reviewed by native speakers).

Security: the new `GET /api/auth/invitation-status` needs a session. It returns the state and workspace id only to the invited address; anyone else gets `wrong-account`. Request logs still omit query strings.

## Files

- `apps/api/src/auth/invitation-status.ts` (new)
- `apps/api/src/auth/auth.ts`
- `apps/api/test/invitation.test.mjs` (new)
- `apps/web/features/auth/invitation-card.tsx`
- `apps/web/features/auth/auth-card.tsx`
- `apps/web/features/api/client.ts`
- `apps/web/lib/i18n/messages.ts`
- `HANDOFF.md`, `CHANGELOG.md`, `TECHNICAL_DEBT.md`, this report

## Test results

- Typecheck, lint, web build: pass.
- API tests: 15/15 on local PostgreSQL; 14 pass and 1 skipped in memory.
- Temporary Node script (not committed): request timeout and the invitation page's load states, pass.

| #   | Scenario                           | Covered by                             | Gap                                     |
| --- | ---------------------------------- | -------------------------------------- | --------------------------------------- |
| 1   | Existing user accepts              | API test                               | Run without email verification enforced |
| 2   | Register, verify, accept           | Verification test only                 | Not run as one flow                     |
| 3   | Signed out                         | Script (state)                         | Screen not seen                         |
| 4   | Redirect to Kanban                 | Script (address)                       | Board not seen                          |
| 5   | Reopen accepted                    | API test, script                       |                                         |
| 6   | Duplicate acceptance               | API test (concurrent and half-failed)  |                                         |
| 7   | Wrong email                        | API test                               |                                         |
| 8   | Expired, revoked, invalid          | API test, script                       |                                         |
| 9   | Timeout and recovery               | Script (timeout)                       | Retry button not clicked                |
| 10  | Refresh during and after           | Not run                                |                                         |
| 11  | Workspace switching                | Not run                                |                                         |
| 12  | Roles                              | Existing API tests                     |                                         |
| 13  | Tenant isolation                   | Existing API tests, row-level security |                                         |
| 14  | Rejection                          | API test                               |                                         |
| 15  | Sign-up, verify, sign-in, recovery | Existing API tests                     | No web flow run                         |

The Accept and Decline click handlers have no automated test. No browser testing was run.

## Limitations

- A failed JavaScript load is handled by the follow-up below, which is not yet deployed.
- "Forgot password" does not keep the invitation; reopen the emailed link afterwards.
- `members` still has no unique constraint. Add one by migration after checking production for duplicates.

## Deployment

- No migration, new dependency or environment variable.
- **A push to `main` deploys to production automatically.**
- Deploy API and web together; the page calls the new API endpoint.
- Rollback: revert the commit.

## Production checklist (ChatGPT and Muse, after an authorized deploy)

Use test accounts and a test workspace.

1. Invite an existing verified user. Accept. Expect that workspace's Kanban board.
2. Invite a new address. Open the link signed out, create the account, confirm the email. Expect to return to the invitation, then accept.
3. Start on Sign in, switch to Create account, and check the address still has `next=`.
4. Reopen the accepted link. Expect the workspace board.
5. Check the Team page lists the person once, with the invited role.
6. Open a link with a different account. Expect the wrong-account message; "Sign in with another" then the right account returns to the invitation.
7. Check revoked, declined and made-up links each show their own message.
8. Block the API host, open a link, expect an error and "Try again"; unblock and retry.
9. Refresh during and after accepting.
10. Switch between two workspaces; confirm neither shows the other's data.
11. As Viewer, confirm changes are refused.
12. Register, verify, sign in and reset a password as usual.
13. Repeat one acceptance in Arabic and in dark theme.
14. Throughout, watch the Console and Network for failures.

## Follow-up: still hanging after `377f8c8`

One account still hung on both the invitation page and the dashboard. **Cause still not confirmed**; no browser evidence yet.

Browsers ignore `s-maxage`, so the year-long cache header alone is unlikely to have kept an old page in a browser. A tab left open across the deploy, or script files that fail to load in that profile, fit better.

Added, not committed or deployed:

- Pages are sent with `Cache-Control: no-cache` (checked on a local production build; hashed chunks stay immutable).
- A small inline script reloads once when a script file fails to load, and shows a Reload button if the app has not started after 25 s. Its text is English only.
- The invitation page and dashboard give up on any loading state after 25 s and offer a retry.
- The API logs a request still running after 10 s, and one the browser abandoned.

Checks: typecheck, lint, web build pass; web tests 4/4; API 14 pass, 1 skipped (PostgreSQL not rerun). The inline script is tested against a stand-in browser, not a real one. The watchdogs, the abandoned-request log and the screens have no test.

After deploy: confirm `curl -I https://trueteams.net/sign-in` shows `no-cache` (a proxy could override it), then on the affected profile do a hard refresh and record Console and Network.

## Root cause confirmed (29 December 2026)

This replaces the guesses above. A timeout, a stale HTML page or a tab left open were not the cause.

**Cloudflare holds an empty copy of one shared script**, `/_next/static/chunks/0az93qf9gr6ze.js`.

Evidence, `1e76b77` in production:

- That URL: `200`, **0 bytes**, `cf-cache-status: HIT`, `Age` about 23.8 h, `immutable` for one year (PoP `MCT`).
- Same URL with a query string: 5,364 bytes. Its cached `ETag` also says `0x14f4` = 5,364, so the origin answered with the full file's headers and no body.
- Of 45 assets reachable from nine pages, it is the only one that differs from the origin. All nine pages load it.
- In a browser on the live sign-in page: the password toggle does nothing and the recovery panel appears.
- On a local production build: emptying that script gives the same two symptoms; restoring it brings the toggle back.

A script that arrives empty with status 200 raises no error. The runtime waits for it, React never starts, and every page stays as the server drew it.

Why earlier fixes missed it: they changed code that never ran. The file name is a hash of the content, so later deploys kept the same URL and the same bad copy. The `no-cache` header covers pages, not scripts.

**Not established:** why the origin sent an empty body. It was cached about 28 December 11:04 UTC, minutes after a build, on the day the account had 152 NPROC faults. That is a lead only; check the server logs.

### Fix

- The deploy sets `NEXT_DEPLOYMENT_ID` for each run, so every asset URL is new (`?dpl=`). Earlier bad copies, at Cloudflare or in a browser, are never requested again. No server variable is needed.
- The deploy's last step, `scripts/verify-assets.mjs`, compares every public asset byte for byte with the build and fails the run on a difference. It does not roll back. If Cloudflare challenges the GitHub runner, this step will fail for that reason.

This stops a bad copy surviving a release. It does not stop the origin from sending one; the verify step is what would reveal it.

Files: `.github/workflows/deploy-production.yml`, `turbo.json`, `scripts/verify-assets.mjs` (new).

### Results

| Check                                                                       | Result                                                  |
| --------------------------------------------------------------------------- | ------------------------------------------------------- |
| Typecheck, lint, build                                                      | PASS                                                    |
| Web tests 4/4; API 14, 1 skipped                                            | PASS                                                    |
| Deployment ID reaches the pages through `pnpm build`                        | PASS (local)                                            |
| Verify script: good build, then one empty chunk                             | PASS (local)                                            |
| Production sign-in interactivity                                            | FAIL (not yet fixed live)                               |
| Production invitation, accept, board redirect, account and permission cases | BLOCKED (page cannot start; signing in needs the owner) |

### Now, and rollback

- To restore the live site before any deploy: Cloudflare, Caching, Configuration, Custom Purge, that one URL. Then hard refresh (`Ctrl+Shift+R`) in affected browsers. Check that the URL returns 5,364 bytes.
- Rollback of this change: revert the commit and push. No migration or server setting is involved.

## Change: recovery script removed

The inline plain-JavaScript recovery script, its ready signal and its test are removed; the web app is React only. The React 25 s watchdogs stay. If a script file fails to load, the page no longer reloads or says so.
