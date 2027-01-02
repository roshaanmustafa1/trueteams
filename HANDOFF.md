# TrueTeams Handoff

## Finished cards (2 January 2027, Claude Code)

- On main, uncommitted. The snapshot has a new required field `finished`: when each task in Done was last finished, read from the activity history, so there is no migration. A task whose due date the app filled in is left out, as in Reports. Deploy the API before the web app.
- Cards show a green tick and "Late 2d" (`card-pills.tsx`). Not checked in a browser.

## Border radius (2 January 2027, Claude Code)

- On main, uncommitted. Nested corners follow inner = outer - inset; the rules, tokens and exceptions are in DESIGN_SYSTEM.md, Border radius. It replaces the earlier "10% less round" rule. New tokens in `app/globals.css`: `--radius-xs`, `--radius-card`, `--radius-option`. `FileRow` has a new `nested` prop.
- Only radii changed. Position, size, spacing, colour, shadow and type of every visible element were compared before and after in the browser's sample workspace (/preview): 32 screens at 1440px light, 23 at 390px dark, and 6 public pages. The differences left were popups and the new card form still opening, measured while they moved.
- A dragged card's copy and the gap it opens were seen working. /preview is read-only, so a drop that is saved was not checked.
- Passed: web typecheck, lint, format, tests 82/82, production build. Not checked in a browser: screens of a signed-in account (the sample workspace uses the same components), a comment or message with a file, tablet beyond one screenshot, other browsers, independent QA.

## Chat, notifications and project page (2 January 2027, Claude Code)

- On main, uncommitted, not checked in a browser. No new dependency or environment variable.
- **Migration 20270102000100_message_edits** (`messages.edited_at`, nullable) is applied to the local trueteams and trueteams_test only. Staging and production need it BEFORE the new API, as trueteams_owner, and the API before the web: without the column every chat request fails.
- Single messages: `PATCH` and `DELETE …/messages/:id`, the sender's own only, otherwise 404. "Delete for me" is kept in this browser like the rest of `prefs.ts`, so it differs per device. The menu is `message-menu.tsx` (memoized), a message is edited in the message box (`message-composer.tsx`), where an unsent draft waits meanwhile.
- Announcements use the toasts, now under the header on the bell's side, for all toasts of the app. `notify` takes a picture and a button. Messages are announced by `messaging-dock.tsx` (rules in `unread.ts`, tested), teammates' task activity by `layout/task-news.tsx`. Muted chats and kinds stay silent, as does the chat that is open.
- New: the workspace asks for the newest notification every 30 seconds while the tab is visible (`newest` in the provider) and loads everything again only when it is unknown. Before, other people's work showed only on coming back to the tab. New messages are found every 15 seconds, or 4 with the message list open. Nothing is announced while the tab is hidden.
- Unread counts are messages, not conversations. `use-unread-messages.ts` reads an unread chat once more when its newest message changes. "Mark all as read" now also covers chats that had been read before.
- Project marks are round and project colours use the app's own fills (`tones.ts`); people in the project form are pills. "Add Team Member" beside the avatars above the board adds someone to the open project, for owners and admins; it replaces the same list inside the avatars' menu.
- Rendering (from reading the code, not profiled): `TaskNews` draws nothing. The dock renders once more when an unread chat has been read for its count; board cards read none of this.
- Passed: API tests 39/39 on PostgreSQL and 37 in memory (2 need PostgreSQL), web tests 82/82, typecheck and lint of both. Not run: browser, web build, independent QA.

## Board changes (2026-12-31, uncommitted on main)

- Cards: people stay still on hover, "Mark in review", and a card seen moving to Done (`features/kanban/fly-card.ts`).
- New card editor laid out like the finished card; its description, checklist and file editors close when done.
- Owner's decision: no "All projects" board. `inProject` in `features/dashboard/context.ts` gives the board, Time and Calendar a project: the open one, the last one on this device, or the first active one. The project option is gone from the new card editor.
- Header and sidebar: one of each in `features/dashboard/layout/app-shell.tsx`. They read `useShell()`, not `useWorkspace()`, so they render only when something they show changes; keep it that way.
- Cards jumped when the new card form closed: fixed in `use-flip.ts`, measured in the browser preview.
- Documents (sidebar), Deadlines (Overview) and Reports still cover the whole workspace.
- Rendering: `features/dashboard/context.ts` has several contexts. Read the smallest one: `useActions()` (never changes), `useBasics()` (people, projects), `usePanel()`, `useChat()`, and `useWorkspace()` only where tasks are shown. New data goes through `lib/keep-same.ts`, so unchanged tasks stay the same objects; `TaskCard` is memoized on that. Pass it no new objects or functions. The running timer reaches a card as its `since` prop, so other cards do not render for it.
- Rendering accepted by the independent audit (31 December 2026, React Profiler, 195 commits, real 16-card board): no unaffected `CardBody` rendered again. While a card is dragged, the drag library renders the light `TaskCard` around each card; leave that alone. Not confirmed there: that returning to the tab really fetched again. Boards with hundreds of cards were not measured.
- Dragging (1 January 2027, branch `feat/pragmatic-drag-and-drop`, uncommitted): dnd-kit is replaced by `@atlaskit/pragmatic-drag-and-drop`. While a card is dragged React does not render the board: `drag-gap.ts` opens the gap on the page itself (`data-gap`, `data-lifted`) and `use-flip.ts` slides the cards; only the final move goes through `save`. The dragged card stays on the page, because the browser ends a drag when its element is gone. `drag-spot.ts` has the tested placement rules. `[data-stage]` is as tall as the board so that it catches drops. `save` in `workspace.tsx` keeps unanswered moves on top of older server answers (`withMoves`). Not tested: real phones, Firefox, Safari, a screen reader, and the signed-in board. To go back: copy `Worklane-backups/pre-pragmatic-dnd-2027-01-01/restore` over the repository, delete `drag-gap.ts`, `drag-spot.ts` and `test/drag-spot.test.ts`, run `pnpm install`.
- Moving background (1 January 2027, same branch, uncommitted, not checked in a browser): `features/dashboard/layout/backdrop.tsx` loads `moving-waves.tsx`, the default background in both modes: React Bits' GradientWaves with the owner's values in light mode and navy in dark mode. Ours: 70% opacity in light mode, for readable text, and a pixel ratio of 0.75, for speed (not measured). The light follows the cursor and a click on the empty page sends a swell. Grainient is now only on the website. The waves stand still while a card is dragged, below 64rem, with a touch pointer and with reduced motion. It replaces the `--app-glow` rules in `globals.css`. The header is transparent over it (`data-backdrop`) and blurs what scrolls below it. The owner wants no new custom CSS.
- Sidebar pills (1 January 2027, same branch, uncommitted, not checked in a browser): `RailButton` in `layout/rail.tsx` opens by CSS alone. The rail scrolls, which would cut the pills off, so its box is 320px wide over the page and lets the mouse through except on its buttons; the sidebar itself still takes 44px.
- Deadlines on cards (1 January 2027, same branch, uncommitted): the owner had the red border and blinking removed and wants another warning, not chosen yet. `deadlineOf` in `features/dashboard/model.ts` is kept for it and is used only by its test until then.
- No outlines (1 January 2027, same branch, uncommitted, not checked in a browser): the owner wants shadows instead of borders. See Palette in DESIGN_SYSTEM.md. `shadow-panel` is gone; use `shadow-soft`. Shared components changed, so the sign-in pages' buttons and the design system page follow; the website does not use them.
- Project pictures and save feedback (2 January 2027, same branch, uncommitted, not checked in a browser): `projects.image` is a data URL of up to 60,000 characters, checked in `packages/api-contracts/src/work.ts`; `features/projects/project-mark.tsx` draws it. What is said after a save is in `features/dashboard/saved-title.ts`, shown by `save` in `workspace.tsx`. Migration 20270102000000_project_images is applied to the local trueteams and trueteams_test only: staging and production need it, and 20270101000000_backgrounds, BEFORE the new API, and the API before the web. Passed: API tests 39/39 on PostgreSQL, web tests 78/78, typecheck and lint of both.
- Background (1 January 2027, same branch, uncommitted, not checked in a browser): `features/workspaces/background-picker.tsx` in Settings, the app's own or a picture (solid colours were built and removed at the owner's wish; who had one sees the default), the saved choice in `layout/background.ts`, shown by `layout/backdrop.tsx`. A picture sets `data-backdrop="picture"`, which makes the header blur instead of paint. The choice is kept per person in this browser, the pictures on the server (`backgrounds` table, three per person, 512 KB each, private to them, same in every workspace). `lib/webp.ts` converts in the browser, without a library. Migration 20270101000000_backgrounds is applied to the local trueteams and trueteams_test databases only. **Not to staging or production**: apply it there as trueteams_owner before the API is deployed. The sidebar has no surface (the owner had its capsule removed), 16px from the page; this replaces the earlier 10px on both sides. Demo mode has no choice of background. Each person sets the look of a picture in Settings (`features/workspaces/picture-look.tsx`): blur, overlay, its colour and the colour of text straight on the page, apart for light and dark mode, saved in this browser under `trueteams:background:<id>:look`. It starts as black (light) or navy (dark) at 60% with a 4px blur; in light mode the dark page text is unreadable on that until white is chosen. Text placed straight on the page takes `pageText` or `pageMutedText` from `layout/background.ts`; text straight on the page can still be hard to read on dark pictures in light mode, and on bright ones in dark mode.
- Paper plane button (1 January 2027, same branch, uncommitted, not checked in a browser): `components/react-bits/fold-send.tsx` is the owner's chosen React Bits FoldSend without its CSS file, as a shared submit button that takes `pending` and `failed` from its form. `RecordForm` shows it with `sends`; only the invitation form does so far.
- Rubber pills (1 January 2027, same branch, uncommitted, not checked in a browser): `components/react-bits/rubber-segment.tsx` is the owner's chosen React Bits RubberSegment without its CSS file, used for the project tabs and the Direct/Teams/Archived pill. Choosing a project tab renders the tabs anew, so the thumb's place is kept by `id` and it goes on from there. Every other switch still uses `SegmentedControl`, whose `nav` look is gone.
- Jelly sidebar (1 January 2027, same branch, uncommitted, not checked in a browser): `components/react-bits/jelly-stack.tsx` is the owner's chosen React Bits JellyRadio, turned into a column and written without its CSS file. The icons stay round and are still navigation buttons, not radios; hover pills and counts are as before. The mobile menu has no jelly.
- Dark mode matches light (1 January 2027, same branch, uncommitted, not checked in a browser): fills under white words (open page, open tab, counts, badges, own messages, chosen day) use `bg-button`, stage names and alert counts `bg-solid-*`, one value for both modes in `app/globals.css`. Lists are solid `#0a1430` with `#132148` cards. `--primary` stays light blue in dark mode for links, focus, switches and charts.
- Light colours (1 January 2027, same branch, uncommitted, not checked in a browser): "Graphite and blue" replaces the darker grey lists and deeper blue described further down; same block in `app/globals.css`. The owner disliked both themes and asked for light first; they tried a #e0e0e0 page with grey cards on white lists, then chose this scheme. `--task` (`bg-task`) can colour the board's cards apart from other cards. Next: dark mode (`.dark` and `waves` in `layout/background.ts`), where the website's dark surfaces use the same tokens. The blues are now the owner's own, from a picture: navy #001b48 (not on buttons: both modes hover to `--button-hover` #1b2f52), royal #02457a (buttons, primary), soft blue #018abe; `--ice` is gone, and highlights are grey #e9ecf1 because white does not show on white. Dark mode buttons are the royal blue (`--button`).
- Design system link (1 January 2027, same branch, uncommitted, not checked in a browser): back in the sidebar above Theme, for every role. `RailButton` in `layout/rail.tsx` is a link when it gets `href`.
- Counts on icons (1 January 2027, same branch, uncommitted, not checked in a browser): `layout/counts.ts` (tested) has the rules, `AlertCount` in `components/ui/badge.tsx` the look. What is new since the last visit is kept in localStorage (`use-seen.ts`, key `trueteams:seen:<workspace>:<viewer>`), so it differs per device; on the first visit nothing is new. Documents have no author in the data, so one a person adds elsewhere also counts for them. The counts are part of `useShell()`, so the header and sidebar render again only when a number changes.
- Animated icons (1 January 2027, same branch, uncommitted, not checked in a browser): `components/icons`. `hover-icons.tsx` shows the plain Lucide icon and loads its moving version, and Motion with it, at the first hover or keyboard focus of the button around it. The 66 moving icons are copied into `animated/` (ISC; its README says how to add one). `state-icon.tsx` is for icons that change with a state, by `morphicons`. New dependencies: `motion` 14 and `morphicons` 2. Everything in `features/kanban` keeps plain Lucide icons on purpose, because a large board is slow already; so do icons outside a button, link or menu item, such as those of headings and notices. After a `lucide-react` update, `test/icon-shapes.test.ts` tells which paths to copy again. To go back: `Worklane-backups/pre-animated-icons-2027-01-01`, then `pnpm install`; `pre-animated-icons-2-2027-01-01` has only the sidebar and header moving.
- Instant cards and messages (1 January 2027, same branch, uncommitted, not checked in a browser): `addCard` in `workspace.tsx` keeps unconfirmed cards in `newCards`, apart from `data`, so that only the board shows them; no other page can use a task the server does not know. Such a card is `inert`, and nothing can be dropped beside it. They are sent one after another. `conversation.tsx` does the same for messages (`outgoing`). `lib/still-waiting.ts` (tested) matches them to what the server lists, so that a refresh in between does not show one twice. Unsaved ones live in memory: a failed card is lost on a reload, a failed message when its chat closes. Files from before: `Worklane-backups/pre-instant-add-2027-01-01`.
- Drag glitches (1 January 2027, same branch, uncommitted): `follow-pointer.ts` moves the dragged card's copy in the browser's own drag events, because the library reports a move a frame later and drops the last one. The copy is shown with `flushSync` before the card is hidden. `settle` in `board-drag.tsx` keeps its glide on the slot while that moves. Checked in headless Edge on an isolated in-memory workspace, production build: 0px between pointer and landing start (up to 330px before). Not tested: touch, real phones, Firefox, Safari. The 200-card board is slower than 60 fps, see TD-09. Backup: `Worklane-backups/pre-drag-stability-2027-01-01`.
- Shared pieces in `components/ui`: `panel` (box classes), `Badge`/`CountBadge`, `Popover`, `FileRow`, `SearchInput`, one `Tooltip` (replaces Hint and SideHint) and `SegmentedControl` for every tab switch; `features/dashboard/person-header.tsx` tops both person popups. Use these instead of writing the classes again. `features/views/task-table.tsx` is unused and was left as it is.
- Web typecheck, lint, format and tests pass. The board's dragging was checked in a browser and the production build passes; the rest was not checked in a browser.

## Viewer role removed (31 December 2026, Claude Code)

- On main, uncommitted. The roles are owner, admin and member. The role is gone from the contracts, API, web, public site, seed and tests; an invitation as viewer is refused with 400. No dependency or environment change.
- Migration 20261231000000_remove_viewer_role turns viewers and viewer invitations into members, so they can now edit. It keeps no record of who was a viewer.
- Applied to the local trueteams database (4 members, 4 accepted invitations) and trueteams_test. Backup: ../Worklane-backups/db-pre-viewer-removal-2026-12-31.sql.gz. trueteams_restore_drill was left alone.
- NOT applied to production. Order there: backup and count, migrate as trueteams_owner, then push, then count again. If the code goes first, viewers are refused their workspace; the old code works with migrated data.
- Passed on the PC: typecheck, lint, format, web tests 47/47, API tests 38/38 on PostgreSQL. Not run: browser check, web build, production, independent QA.
- Next: owner's go-ahead for production.

## Dashboard UI audit fixes (31 December 2026, Claude Code)

- On main, uncommitted. This part is web only. 14 of the 16 audit findings are fixed; see CHANGELOG.md.
- Left out by the owner: the 10px card text, and the viewer-only controls, since the Viewer role was then removed (above).
- A project view may now name a tab: { project, tab } in features/dashboard/context.ts, ?project=..&view=Calendar in the address. useConfirm (components/ui/confirm.tsx) replaces window.confirm; render its dialog inside the popup that asks. New `touch:` variant in globals.css.
- Not covered: browser Back still closes a form without asking. The app has no way to remove a member or change a role; what happens to that person's tasks must be decided first.
- Also uncommitted: .claude/skills/bmad-agent-ux-designer and skills-lock.json, installed at the owner's request.
- Passed on the PC: typecheck, lint, format, web tests 47/47. Not run: browser check, build, API tests (API unchanged), independent QA.
- Next: owner looks at the pages, on a phone too.

## Google and GitHub sign-in (30 December 2026, Claude Code)

- On review/phase-03, uncommitted. No new dependency or migration. Four optional API variables: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET (apps/api/.env.example). A provider is on only when both of its values are set; GET /api/v1/features says which.
- Same email as an existing account: Better Auth's default, joined only when both the provider and our account have confirmed the email; otherwise the person is sent back to /sign-in with an explanation. The provider's photo is not stored (remote address). With SMTP set, an email the provider has not confirmed gets a confirmation mail and no session, as with passwords.
- Production needs API_URL=https://api.trueteams.net, because the redirect address is built from it. Deploy the API before or together with the web app: the new sign-in and forgot-password screens expect the new features answer.
- Passed on the PC: typecheck, lint, format, API tests 36/38 (2 PostgreSQL ones skipped), web tests 44/44, web build. GitHub's answers are faked in test/social.test.mjs. NOT VERIFIED: real Google and GitHub credentials, browser, PostgreSQL, production, independent QA.

## Sleeker board (30 December 2026, Claude Code)

- On review/phase-03, uncommitted. Smaller sizes, spacing and shadows for the header, tabs, filter bar, lists, cards and new-card forms (features/dashboard/layout, features/dashboard/task-tabs.tsx, features/kanban); the loading skeleton matches. Reveal takes a className for the margin below it; the Projects, Documents, QA and task table sections that use it still lack that margin.
- The sidebar and header have no panel behind them, as the owner asked from a reference picture. The header still paints the page's own background, to hide what scrolls under it.
- Light colours of the dashboard follow the reference picture the owner liked best: near-white page, cool grey lists, white cards, one blue. The sidebar has no background; a black one was turned down. Set in app/globals.css for pages holding [data-dashboard] or .auth-backdrop; the navy column of the sign-in pages must stay as it is.
- Passed on the PC: typecheck, lint, format, web tests, web build. Not run: browser check, independent QA.

## Member details popup (30 December 2026, Claude Code)

- On review/phase-03, uncommitted. features/dashboard/member-button.tsx: a person's picture opens a popup with role, task counts and a direct chat button. A count opens the main board filtered to that person and status (showCards in features/dashboard/context.ts, status in features/kanban/filters.ts). Used on cards, comments, notifications, the Team page and the Team widget. Pictures that already do something else (board filter, assignee pickers, activity rows, chat) are unchanged.
- Passed on the PC: typecheck, lint, format, web tests. Web build passed too. Not run: browser check, independent QA.

## Board card icons (30 December 2026, Claude Code)

- On review/phase-03, uncommitted. The icons at a card's foot (features/kanban/task-card.tsx) open the task at that part, through a new `section` address parameter (features/dashboard/routing.ts), and that part blinks twice (features/tasks/task-detail.tsx). Unfinished cards due today or tomorrow have a pulsing light red border, late ones a steady red one; finished cards have a Done badge, a green border and a struck title (deadlineOf in features/dashboard/model.ts, .deadline-near and .deadline-late in globals.css).
- Passed on the PC: typecheck, lint, format, web tests. Not run: browser check, build, independent QA.

## Account pages feedback (30 December 2026, Claude Code)

- On review/phase-03, uncommitted, beside the storage changes below. No API, dependency, migration or environment change.
- features/auth: buttons show a spinner and what is happening until the next page opens; each field has its own message (auth-validation.ts) and each password box its own eye (auth-field.tsx). components/ui: new Notice, and `loading` on Button. An expired confirmation link no longer also says "Email confirmed".
- app/(auth)/layout.tsx: the artwork is sized from the room between logo and text, and hidden when there is too little. New `short:` variant (height up to 40rem) in globals.css.
- Passed on the PC: typecheck, lint, format, web tests 40/40, web build. Not run: browser or visual checks, API tests (API unchanged), production, independent QA.
- Any email provider can sign up. The Google and GitHub buttons are connected in the section above.
- Next: owner looks at the pages, on a short screen too.

## Storage management (30 December 2026, Claude Code)

- On review/phase-03, uncommitted. Not pushed, merged or deployed. No application code, dependency, migration or environment change.
- The Turborepo cache held copies of the Next.js development output. turbo.json now leaves it out and limits the cache to 7 days and 2 GB; scripts/package-deploy.mjs leaves it out too. The old cache and deploy-output were deleted.
- Added pnpm storage:report, clean:preview and clean, with tests in pnpm test. See docs/devops/storage.md.
- Passed in clean copies on Node 26.13 and 22.18: frozen install, build, typecheck, lint, format, tests (API 29/29 on PostgreSQL, web 36/36, scripts 8/8), packaging, and a build after pnpm clean. On Node 26: 18 local browser flows and a 280-screen comparison; only the animated home page differs, also between two runs of one build. Not run: production, other browsers, independent QA.
- Next: owner review.

## Phase 03: API contracts and transport (29 December 2026, Claude Code)

- Local branch review/phase-03 on top of review/phase-01-02 (465c2a2). Not pushed, merged or deployed. No new dependency, migration, environment variable or design change.
- Every /api/v1 route has a Zod response schema that the server enforces and the web app checks again. The web client accepts only what a call expects (JSON, 204 or a file). Malformed ids and input are a 400, a lost database is a 503, and all /api/v1 errors have one shape. See docs/api.
- A saved change is no longer reported as failed when only the refresh fails. Editors send the version they were opened on, so a newer change is refused with a 409 instead of being overwritten.
- Passed on Node 26.13 and 22.18: build, typecheck, lint, format, tests (API 29/29 on PostgreSQL, web 36/36). Local browser flows and a 280-screen comparison passed. Not run: production, other browsers, independent QA.
- Deploy the API before or together with the web app: the new web app expects what the new API sends.
- Next: independent review, then the owner decisions in the completion report, which is kept out of the repository.

## Phase 01 and 02: refactoring and shared UI (29 December 2026, Claude Code)

- Local branch review/phase-01-02, not pushed, merged or deployed. A push to main deploys to production. Backup: ../trueteams-pre-phase01-20261229.tar.gz.
- Split the task service, translations, chat window and API provider; moved shared UI into components/ui; centralised repeated colours. No dependency, database, API contract or deployment change.
- Passed: lint, typecheck, build, format, tests (API 17/17 on PostgreSQL, web 8/8 at that commit), local visual comparison and click-through. Not run: production, independent QA.
- Review corrections (follow-up commit on the same branch): Node.js range now ^22.18.0 || >=24.0.0, which the web tests need; useObjectUrl no longer shows a previous request's file or error; calendar-day maths is back in UTC, for every caller; DESIGN_SYSTEM.md describes the blue design.
- Passed after the corrections: lint, typecheck, build, format, tests (API 17/17 on PostgreSQL, web 13/13 on Node 26 and 24), and local browser checks of drag and drop, timer, chat files, card dates, members, wrong password, hover states and animations. Not run: Node 22 itself, production, independent QA.
- Next: independent review, then the open owner decisions in the completion report, which is kept out of the repository.

## AUTH-INV-001: cause confirmed (29 December 2026)

- Inline recovery script and web tests removed (owner: React only).
- Cloudflare serves a 0-byte copy of static/chunks/0az93qf9gr6ze.js (cached HIT, immutable); the app never starts. Fix (pushed to main, live check pending): per-run NEXT_DEPLOYMENT_ID plus scripts/verify-assets.mjs as the last deploy step. Details and evidence in docs/AUTH-INV-001-report.md.
- Still open: why the origin sent an empty body; production verification of the full invitation flow.

## AUTH-INV-001 follow-up: load recovery (29 December 2026)

- 377f8c8 is in production; these changes are uncommitted. Page no-cache header, inline reload/recovery script, 25 s loading watchdogs, slow and aborted request logs, `pnpm --filter @trueteams/web test`.
- Passed: typecheck, lint, web build, web tests 4/4, API 14 + 1 skipped, local header check. Not run: PostgreSQL tests, browser checks, production.
- Cause of the one-account hang still unconfirmed. See docs/AUTH-INV-001-report.md.

## AUTH-INV-001: invitation acceptance (29 December 2026)

- Branch main, uncommitted, not deployed. A push to main deploys to production.
- Added GET /api/auth/invitation-status, a guard against a second membership, 20 s read / 60 s write request timeouts, explicit invitation page states, and the invitation destination on the sign-in/sign-up footer links. No migration, dependency or env change.
- Passed: typecheck, lint, web build, API tests 15/15 on PostgreSQL (trueteams_test), 14 + 1 skipped in memory; throwaway Node check of the timeout and invitation load states. Not run: browser checks, anything against production, the accept/decline click handlers.
- Root cause of the production skeleton is NOT confirmed. Next: capture the browser Network and Console on trueteams.net, then ChatGPT and Muse verify after an authorized deploy. Do not mark resolved before that.

## Shared hosting NPROC tuning (28 December 2026)

- Actual CloudLinux NPROC limit verified in cPanel 28 December 2026: 150 (raised from 100 that evening, 152 faults that day). Deploy guard budget updated 100 to 150, reserve stays 30.

- Branch main, local changes pending. Existing untracked claude-deploy-note.txt, deploy-output/ and paste-claude.ps1 left alone. Backup at ../trueteams-pre-nproc-20261228-211107.tar.gz.
- .github/workflows/deploy-production.yml and scripts/package-deploy.mjs reuse the CI Prisma build, omit Next cache, check thread headroom, scope rollback to this release and sequence restart requests.
- apps/api/src config, database, app, snapshot and work repositories bound pool, mail and snapshot work. apps/web/server.js, next.config.mjs and features/messages reduce startup and polling work. Both .env.example files point to docs/devops/nproc.md.
- Verified 28 December 2026 on the PC: typecheck, lint and build pass (web 19 routes, next.config.mjs loaded); API tests 11 pass, 1 skipped (PostgreSQL). dist/generated/prisma/client.js imports without server-side generation; its runtime comes from the @prisma/client dependency. Polling cleanup/backoff/hidden-pause, snapshot activity limit/read filter and pool config defaults were simulation-tested. Workflow YAML and embedded bash syntax checked. Fixes during review: rollback no longer restarts web when the thread check blocked the deploy before live files changed; formatting in client.ts and nproc.md. No browser, live SSH, deployment or cPanel changes. No measured NPROC result; rollback still restores build directories only and /health can answer from the old Passenger generation.
- Next, confirm hosting budget and Passenger settings, apply startup variables and measure idle, peak and restart counts. Check pool latency and mail delays before adjusting defaults.

## Task delete (26 December 2026, Claude Code)

- DELETE /api/v1/workspaces/:id/tasks/:taskId, owners and admins only. UI: card menu and task details, with a confirm prompt.
- Passed: typecheck, lint, build, API tests in memory (11 pass, 1 skipped). New test: apps/api/test/delete.test.mjs.
- Not passed on PostgreSQL: the local worklane_test database lacks the three latest migrations (project_lists, list_owners, activity_history). Not run: browser checks.
- Format check still fails only on docs/CLAUDE_EMAIL_NOTIFICATIONS_V1.md (not touched). Uncommitted. Backup: ../Worklane-backups/pre-task-delete-2026-12-26.tar.gz.

## Multi-language web (25 December 2026, Claude Code)

- react-i18next in apps/web: English text is the key; translations in lib/i18n/messages.ts and plurals.ts. Switcher on the auth pages, app header and Settings.
- Passed: typecheck, lint, web build, Prettier on apps/web, placeholder check on all entries. Not run: browser or visual checks (Arabic layout unverified), API tests (API unchanged by this task).
- Uncommitted. Backup taken before editing: ../Worklane-backups/pre-i18n-2026-12-25.tar.gz.
- Translations are machine-written; have native speakers review them.

## Staging preparation (22 December 2026, Claude Code)

- Category 09 fixes passed Muse's retest and are committed and pushed (b8b614c).
- Owner chose Vercel (web) + Render (API) + Neon (database). See docs/STAGING_PLAN.md.
- Added: `API_PROXY_URL` rewrite in apps/web/next.config.ts (also in turbo.json and apps/web/.env.example) and render.yaml. Nothing deployed or bought.
- Passed: build, lint, typecheck, format check, and a non-browser proxy check in memory mode. Not tested: Vercel, Render, Neon roles/migrations, client IP behind two proxies.
- SMTP mailbox test: the owner received the test email in the inbox.
- Next: owner accounts, then Neon setup.

## Category 09 QA fixes, ready for retest (22 December 2026, Claude Code)

- Source: docs/QA_REPORT_CAT09.md (Muse). Verdict there: ready for a partner demo with constraints.
- Fixed: C9-01 (Viewer can be invited), C9-03 (expired invitations show as expired), C9-05 to C9-10.
- C9-04 partly: viewers no longer see add-task, message composer, new/edit/delete document and QA actions; only owners and admins see project actions and the invite form. Still shown to viewers: card edit and drag, task detail editing, bulk table actions and timer controls. The server refuses these.
- Open: C9-02 (no project membership) needs an owner product decision.
- Passed: typecheck, lint, build, format check, API tests 10 pass + 1 skipped (memory). Not run: PostgreSQL tests, browser checks. Re-inviting an expired email is unverified. Uncommitted, on main.

## Team chat and direct messages (19 December 2026, Claude Code)

- Project menu > "Team chat" opens that project's channel (visible to the whole workspace; migration 20261219000100). Member rows have a chat button.
- Messages screen: chat list with last message (GET .../messages/recent), plus button for members and team chats (whole team and one per project).
- One "Messages" icon in the rail; inside it, "Team chat" (everyone in the workspace) sits above the private one-to-one chats. UI in apps/web/features/messages; API is GET/POST /api/v1/workspaces/:id/messages.
- Migration 20261219000000_messages is applied to the local worklane and worklane_test databases only.
- New messages arrive by polling every 4 seconds while the chat is open. No unread badges, editing, deleting or attachments. Each conversation shows the latest 200 messages.
- Passed: typecheck, lint, 11/11 API tests on PostgreSQL. Not run: browser or visual QA. Uncommitted, on main.

## Board redesign from the owner's reference image (19 December 2026, Claude Code)

- Overview was redesigned on 2 January 2027 (`features/dashboard/overview.tsx`, `widgets/`): `summary.tsx` counts the viewer's tasks and filters "My tasks" through `task-filter.ts`; `charts.tsx` draws the graphs as plain SVG and boxes, and `glass.ts` is the frosted look. Not yet looked at in a browser.
- The Kanban board is now the default page. Overview was hidden then and returned to the sidebar on 31 December 2026.
- New shell: icon rail (layout/rail.tsx), projects/team/time panel (layout/sidebar.tsx), top bar, and a project header with tabs and Board/Table/List (task-workspace.tsx). Colors are the existing tokens.
- Not copied from the image because there is no data for them: online status, view and attachment counts. Cards show priority, due date and comment count instead.
- Passed: typecheck, lint, web build, format check. Not run: tests, browser or visual QA. Uncommitted, on main.

## Category 11-B web connected to the API, ready for QA (18 December 2026)

- With NEXT_PUBLIC_API_BASE_URL set (it is in apps/web/.env.local) the web app uses the API: sign up, sign in, reset, invitations, sign out and every dashboard action. Without it, the browser demo runs as before.
- New: GET /api/v1/workspaces/:id/snapshot; apps/web/features/api; dashboard/data/api-provider.ts. Comment limit is now 4000 characters.
- Run: start Docker Desktop, then pnpm dev (web 3000, API 4000).
- Passed: typecheck, lint, build, format, 10/10 API tests on PostgreSQL, and a non-browser end-to-end script that drove the web data provider against the API (owner and invited viewer). Not run: any browser test, real email.
- Set AUTH_SECRET in apps/api/.env, or every API restart signs everyone out. Without SMTP settings no email is sent; share invitation links with Copy link on the Team page. Password reset needs SMTP.
- Next: QA of the connected app, then Category 11 review. Uncommitted, on main.

## Category 11-A database ready for review (18 December 2026)

- The API stores everything in PostgreSQL when DATABASE_URL is set, and in memory otherwise.
- Prisma 7 (apps/api/prisma). Migrations are hand-written SQL and are the source of truth; do not use `prisma migrate dev` or `db push`, which would drop the foreign keys and indexes the schema file does not declare.
- Tenant tables use forced row-level security; each query binds its workspace inside a transaction. The API refuses a superuser or BYPASSRLS connection.
- Apply migrations with the owner role: `DIRECT_URL=... pnpm --filter @worklane/api exec prisma migrate deploy`.
- Database tests: set TEST_DATABASE_URL (app role, local worklane_test database), then pnpm test.
- Passed: 10/10 tests against PostgreSQL 17, conventions check, typecheck, lint, build, API start. Uncommitted, on main.
- Added: @prisma/client, @prisma/adapter-pg, prisma. Install scripts allowed for prisma and @prisma/engines.
- Next: connect the web app to the API. It still uses the browser demo data.

## Category 10 complete for review (18 December 2026)

- 10-H: in-process job queue with retries for email, drained on shutdown (apps/api/src/jobs).
- 10-I: reset tokens redacted from request logs, bounded auth bodies, security headers, API_TRUST_PROXY, and committed tests (apps/api/test).
- Run: pnpm test (node:test, in memory, no network or database).
- Passed: test (9/9), typecheck, lint, build, format check. Independent review of authentication and tenancy is still required. Uncommitted, on main.
- Next: Category 11 (database, then connect the web app). It needs Docker or another PostgreSQL.

## Category 10-G ready for review (18 December 2026)

- API for documents, time entries, one timer per person, issues, test cases and a report summary (apps/api/src/records, packages/api-contracts/src/records.ts).
- People change only their own time; owners and admins may change anyone's. A project with linked records cannot be deleted.
- In memory until Category 11. Passed: typecheck, lint, build and the throwaway API smoke test. Uncommitted, on main.
- Next: 10-H background jobs, 10-I hardening and committed tests.

## QA fixes and Category 10-F (18 December 2026)

- Branch main (the owner committed and pushed earlier work). These changes are uncommitted.
- Fixed C7-01 to C7-05 from docs/QA_REPORT_CAT07-08.md; not yet retested in a browser. C7-06 to C7-25 stay open.
- 10-F: API for comments, subtasks and per-user notifications (apps/api/src/work). In memory until Category 11.
- Passed: typecheck, lint, build and the throwaway API smoke test.
- Next: 10-G documents, time, issues and reports.

## Frontend design first (18 December 2026)

- Owner direction: finish the frontend design now; connect it to the API later.
- Added design-only screens: /sign-in, /sign-up, /forgot-password, /reset-password, /accept-invitation (apps/web/features/auth, app/(auth)) and a 404 page. They store and send nothing and say so.
- Passed: typecheck, lint, build and HTTP status checks. No browser or visual QA. Nothing committed.

## Category 10-A to 10-E backend ready for review (18 December 2026)

- Better Auth 1.7.30 (owner choice) handles users, sessions, organizations as workspaces, roles (owner, admin, member, viewer) and invitations at /api/auth. Nodemailer sends through SMTP (24hostio) from apps/api/.env.
- /api/v1/workspaces/:workspaceId serves projects and tasks. Contracts: packages/api-contracts/src/work.ts.
- Storage is in memory, so data is lost on restart and production start is refused until Category 11.
- The web app still uses its browser demo provider. It has no sign-in, /accept-invitation or /reset-password pages yet.
- Added to apps/api: better-auth, nodemailer, zod, @types/nodemailer.
- Passed: build, lint, typecheck and a throwaway in-memory API smoke test. Real SMTP delivery not tested. Nothing committed.
- Next: 10-F notification events, 10-G documents/time/issues/reports, 10-H jobs, 10-I hardening and tests.

## Category 08 complete for review (18 December 2026)

- 08-A to 08-J are implemented with browser-local demo data. None has had browser QA.
- Code: apps/web/features/views, features/workspaces/preferences.tsx, features/dashboard/{modules,notifications,dates}.ts and data/{modules,module-storage}.ts.
- Invitations send no email and grant no access; roles are display only.
- Passed: pnpm lint, typecheck, build and a throwaway Node smoke test. No dependencies added, nothing committed.
- Next: Category 10, starting with 10-A API contracts. Decide the authentication approach before 10-B. Run QA after 10.

## Category 08 progress (18 December 2026)

- 08-A list/table, 08-B calendar and 08-C timeline are ready for review. 08-D to 08-J are not started.
- Code: apps/web/features/views and features/dashboard/dates.ts. Tasks gained a start date; the provider gained schedule and bulk changes.
- Passed: pnpm lint, typecheck, build and a throwaway Node smoke test. Browser checks not run.
- Next: 08-D team and invitations UI.

## Owner decisions (18 December 2026)

- Develop through Category 10, then run QA.
- The Category 08 to 15 scope arrived and is recorded in docs/ROADMAP_SCOPE.md.
- The owner is installing Docker for the PostgreSQL work.
- Necessary packages may be added with pnpm; record each one here.
- No commits for now.

## Category 07-A, workspace and project management (18 December 2026)

- Ready for review. Independent retest of Categories 02-06 passed (docs/QA_RETEST_CAT02-06.md). Branch master; nothing committed or pushed.
- Added Projects and Settings views: project create, edit, archive, restore and delete (empty projects only); workspace create, rename and delete (user-created only).
- Scope was derived from the tracker title; no written specification exists. Members and invitations are not included.
- Code: apps/web/features/projects, features/workspaces, features/dashboard/data/{projects,workspaces}.ts. The provider gained listWorkspaces, createWorkspace, renameWorkspace and deleteWorkspace.
- Passed: pnpm lint, typecheck, build, and a throwaway Node smoke test of the provider. Browser checks not run.
- Also fixed retest item RT-02 (the error page resets only the current workspace).
- Next: owner review and browser QA of Category 07; open retest items RT-01 and RT-03 to RT-07.

## QA fix round, Categories 02-06 (18 December 2026, Claude Code)

- Implementation moved from Codex to Claude Code. Source report: docs/QA_REPORT_CAT02-06.md. Branch master; nothing committed or pushed.
- Fixed: QA-01 to 07, 09, 11 to 15 and 17, plus parts of QA-08, 10, 16 and 18. Open items are in TECHNICAL_DEBT.md.
- New files: apps/web/app/error.tsx, features/dashboard/routing.ts, features/dashboard/data/errors.ts and storage.ts.
- Passed: pnpm lint (5/5), pnpm typecheck (8/8), pnpm build (5/5), pnpm format:check. A throwaway Node smoke test of saved-data recovery, validation and panel history passed (not committed; the repo has no test runner).
- Not run: browser checks (not authorized for this round) and screen-reader checks. The sections below are earlier history.
- Next: independent QA retest of E4, E6, E8, F2 to F5, F10, drag handle and Back/refresh with dialogs open.

## Current state

- Current category — 06-A, task detail and collaboration UI. Ready for review; checks not run.
- Active development checkout after integration — `Documents/Projects/Worklane` on `master`. Source branch — `foundation/core-setup`.
- Last checkpoint — task detail opens from existing board/dashboard task links. Categories 02–06 remain local and uncommitted on master.
- Web theme, primitives and previews are in place. The API remains health-only.
- The owner authorized a local foundation commit and fast-forward into master. Preserve the separate agent worktrees. No push authorized.

## Category 06 files and checks

Task detail components and collaboration mutations live in `apps/web/features/tasks`. Properties, description, checklist, comments and task activity share the existing workspace provider. Added a reusable textarea and optional dialog width styling. Panels lazy-load task details and resolve the current task by ID so saved edits stay visible. Existing saved tasks receive empty collaboration fields; board edits preserve those fields.

Read the installed Next.js lazy-loading guide before implementing. Used source inspection and pnpm Prettier formatting only. No lint, typecheck, build, automated tests or browser checks run, per owner instructions. No dependencies added, branch changes, commits or pushes. Existing modified/untracked Category 02–05 files were preserved and extended where needed.

## Category 05 files and checks

Board code lives in `apps/web/features/kanban`. Workspace navigation and the shared demo task provider are under `apps/web/features/dashboard`. Light sidebar colors come from `apps/web/app/globals.css`. Added `@dnd-kit/core@6.3.1` through pnpm and formatted changed files with Prettier. No Category 05 checks run. Browser testing is explicitly excluded.

## Category 02–04 files and checks

The route and theme live in `apps/web/app`. See `components/ui` for reusable controls, `components/theme-switcher.tsx` for the theme selector and `components/design-system` for examples. See `DESIGN_SYSTEM.md` for the usage rules. Inspected Git status, framework guides and local Base UI types. Used pnpm exec prettier --write for formatting. Dashboard components, typed state, demo fixtures and persistence live in `apps/web/features/dashboard`. The Next development indicator is hidden to avoid overlapping navigation.

Passed on the combined implementation — `pnpm lint --force` (5/5), `pnpm typecheck --force --concurrency=1` (8/8), `pnpm build --force --concurrency=1` (5/5).

Browser checks covered light and dark samples, theme persistence, input states, dropdowns, toasts, dialogs, tooltips, loading, swatch copy, mobile navigation, project views, search, workspace switching, task creation and completion, progress, and saved widget settings. Fixed menu dismissal and sidebar highlighting. The owner stopped browser testing before the final URL refresh and Back checks. Do not perform browser testing without a fresh explicit request.

## Category 01 history

Core paths are under root tooling, `apps/web/`, `apps/api/`, and `packages/`. Integration adds `docs/database/`, `docs/security/`, `docs/testing/`, `docs/devops/`, `infrastructure/database/`, and `infrastructure/ci-templates/`, plus centralized project documents.

## Commands and validation

Passed on the integrated worktree: `pnpm install --frozen-lockfile`; `pnpm format:check`; forced `pnpm lint --force`; forced `pnpm typecheck --force --concurrency=1`; forced `pnpm build --force --concurrency=1`; `pnpm list -r --depth -1`; web `GET /` returned HTTP 200; API `GET /health` returned `{"status":"ok"}`. Docker is unavailable and PGlite is not installed, so SQL bootstrap was not run. No browser automation was run.

## Known issues and pending decisions

- The default function privilege revoke now runs in the application database setup script; verify resulting privileges against isolated PostgreSQL before relying on it.
- Prisma schema is reference-only; app integration and migration ownership are pending.
- Audit retention/erasure, tenant terminology, roles, RPO/RTO and coverage thresholds need product/security approval.
- CI templates are inactive and depend on missing scripts, variables, image digest, Dockerfiles and repository protections.
- Root repository has no remote or `main` branch. ESLint 9 has an upstream support warning with current Next plugin.

## Exact next task

- Review Category 06 task details and authorize checks when ready. Cover older saved data, failed writes, properties/completion synchronization, checklist actions and comments. Category 05 checks remain pending. Do not run browser checks without a new explicit request. Category 07 has not started.

## Instructions for next agent

Read `AGENTS.md`, this handoff, `TASK_TRACKER.md`, and the targeted integration docs. Inspect Git status before edits. Preserve uncommitted staged work. Report passed, failed, not run, blocked, and deferred checks separately.

## Local database setup

- Environment-only setup on `main`; existing application changes preserved. Docker Desktop started; `wsl --status` reports docker-desktop / WSL 2. `docker info` succeeded. Docker client/server 29.10.2; PostgreSQL 17.12 (`postgres:17-alpine`).
- Steps 1–8 PASS after recovery: downloaded official image, generated five distinct 40-character alphanumeric passwords in ignored `infrastructure/database/.env`, started Compose and confirmed healthy PostgreSQL bound only to `127.0.0.1:5432`.
- Initial pull failed because docker-credential-desktop was missing from the shell PATH; adding Docker's resources/bin to the process PATH resolved it. No permanent PATH change. Initial bootstrap failed with `/bin/sh^M`; converted only `init/00-bootstrap.sh` to LF and added the targeted `.gitattributes` rule. Recreated only the new `database-postgres-1` container and `database_worklane_pgdata` volume from this setup; no other containers/volumes removed.
- Applied `migrations/0001_foundation.sql` inside the container over TCP as `worklane_owner`, with `ON_ERROR_STOP=1` and a single transaction. Ran `scripts/verify-conventions.sql` as owner with `ON_ERROR_STOP=1`: zero rows. Verified authenticated `worklane_app` connection to `worklane`, `rolsuper=false`, `rolbypassrls=false`. An extra initial verification expression hit constant-folding division-by-zero; the corrected role query passed.
- Set one `DATABASE_URL` line in ignored `apps/api/.env` using app credentials; other lines preserved. No secrets printed or committed. Files changed by setup: `.gitattributes`, `infrastructure/database/init/00-bootstrap.sh` (line endings only), `infrastructure/database/.env`, `apps/api/.env`, `HANDOFF.md`.
- Local foundation database is ready. Category 11 application schemas/repositories/API integration remain another agent's work. No packages installed, application code edited, commits or pushes. Future shells can use `C:\Program Files\Docker\Docker\resources\bin\docker.exe`, or add that directory to their process PATH (including for the credential helper). No reboot/update/sign-in action is required based on the checks run.

## Category 11 QA defects fixed, ready for retest (2026-12-19)

Muse's `docs/QA_REPORT_CAT11.md`: all 12 items PASS, 2 Medium and Low defects. Fixed by Claude Code (uncommitted):

- C11-01: `GET /api/v1/features` returns `{ email }`; without SMTP forgot-password says no link was sent.
- C11-02: the timer refusal names the other workspace. A timer left in a workspace the person can no longer open is dropped so they can start a new one.
- C11-03 to C11-09: reset page without token, sign-in link after reset, mismatch error tied to its field, demo wording hidden when connected, revoke confirmation, sign-out failure message, blank name refused, malformed invitation ids return 400 (not 500).
- C11-10: copy-link fallback, accept lands in the joined workspace, non-managers told why the invitation list is empty, typed dates kept after a refused save, neutral save error, Viewer role spelled out separately.
- Left open: expired invitations are not shown as expired, re-invite replaces the old link (intended), C7-06/C7-07 residuals and other C7 Lows.

Checks: typecheck 8/8, lint 5/5, build 5/5, format PASS; API tests 10/10 on PostgreSQL and 9 pass + 1 skipped in memory; non-browser web-to-API end-to-end PASS. Browser retest NOT run (QA). The API on port 4000 was not listening at the end; start it with `pnpm --filter @worklane/api dev`.

## Category 11 retest PASS (2026-12-19)

Muse retest (`docs/QA_REPORT_CAT11.md` section 7): C11-01 to C11-10 and the smoke and Admin checks PASS; typecheck, lint, format PASS. QA verdict: safe to commit. Nothing committed; commit needs the owner's instruction.

Still open in Category 11's scope (`docs/ROADMAP_SCOPE.md`): development seed; backup and restore drill (`infrastructure/database/scripts/` exist but have not been run). Also open: expired invitations show no expired state; `AUTH_SECRET` and SMTP unset.

## Category 11 seed and restore drill (2026-12-19)

- Backup/restore drill PASS after fixing both scripts in `infrastructure/database/scripts/` (backup now takes `BACKUP_URL` with an RLS-bypassing role and never leaves a half dump named `.dump`; restore keeps owners and grants). Details in `docs/database/08-pooling-and-backup.md`.
- Seed: `apps/api/scripts/seed.mjs` (`pnpm --filter @worklane/api seed` with `SEED_PASSWORD`); local databases only. Run twice on `worklane_test`: created, then unchanged. Not run on the development database.
- Left in local PostgreSQL: database `worklane_restore_drill`, and `/tmp/drill`, `/tmp/drill2` in the container (test data only).
- Category 11 is ready for the owner's review. Nothing committed.

Commit (2026-12-19): the owner asked for one; Category 10 and 11 work is on branch `feat/api-and-database`, not pushed. Earlier "nothing committed" notes are superseded.

## Board lists and interface refresh (24 December 2026)

- Pushed on branch feat/board-lists-and-ui; main unchanged.
- Before a hosted deploy, apply the pending migrations (20261223000000 to 20261224000300) with the owner role, then deploy the API before the web.
- Passed: lint, typecheck, build, API tests (10 passed, 1 database test skipped). Not run: database tests, browser checks.

## Sign-in flow and phone layout (26 December 2026)

- apps/web/proxy.ts sends visitors with no session cookie from / to /sign-in when the API shares the web host; a neutral splash replaces the board skeleton until the session is known.
- Phone fixes from code review: header space, task tabs, closed messaging bar, 16px fields on touch screens.
- Passed: web typecheck, lint; curl check of the redirect. Not run: build, browser checks. Nothing committed.

- Added a WhatsApp share action (card menu and task panel, wa.me link) and an auth loading skeleton (app/(auth)/loading.tsx). Typecheck and lint pass; not checked in a browser.

- Added the public website (app/(site): /home, /pricing) with sample plans; signed-out visitors to / see it. No billing yet. Typecheck, lint and curl checks pass; not checked in a browser or with a production build.

- Redesigned the public website (dark hero, animated app preview, bento features, steps, pricing, FAQ; app/(site)/site.css). Typecheck, lint, curl pass. Not viewed in a browser.

## 2026-12-26: website rebuilt around the real dashboard

- `/preview` renders the real workspace on read-only sample data (`apps/web/features/preview`). On that path `connected` is false, so it makes no API calls. The website shows it in an inert, scaled iframe.
- Website has light and dark modes, full-width layout and the existing React Bits components (Grainient, BorderGlow, SpotlightCard, Counter, ClickSpark). No new dependencies. `product.tsx` was removed.
- Passed: web typecheck, lint, Prettier; `/home`, `/pricing`, `/preview` returned 200. Not run: browser/visual check, production build.
- Open: visual review; mobile app content to be added by the owner later.

## 2026-12-26: navy dark theme

- The `.dark` tokens in `apps/web/app/globals.css` now match the website (navy surfaces, light-blue primary). Light theme unchanged. Lint passed; not visually checked.

## 2026-12-26: website header and button motion

- New `site-header.tsx`: gathers into a floating bar on scroll, active-section pill, phone menu, smooth scroll for in-page links. CSS hover/press animations on buttons. Typecheck and lint passed; not visually checked.

## 2026-12-26: website hero redesign

- Beams and light rings, rotating team headline, scroll-driven tilt on the live preview, floating activity cards (`hero-art.tsx`). Typecheck and lint passed; not visually checked.

## 2026-12-26: three steps section

- `steps.tsx`: a drawing per step, gradient numbers and a line that draws on scroll. Typecheck and lint passed; not visually checked.

## 2026-12-26: website footer

- `site-footer.tsx`: link columns, language chips, large wordmark, smooth back to top. No legal pages yet. Typecheck and lint passed; not visually checked.

## 2026-12-26: website questions section

- `faq.tsx`: two columns, six questions, one open at a time. Typecheck and lint passed; not visually checked.

## 2026-12-26: theme change animation

- `lib/theme-transition.ts`: circular View Transition from the pressed control, used by the website button, the app theme switcher and the D key. Typecheck and lint passed; not visually checked.

## 2026-12-26: website pricing

- `plans.tsx`: monthly/yearly switch, team size slider with totals, highlighted Pro card. Prices remain samples. Typecheck and lint passed; not visually checked.

## 2026-12-26: dashboard backdrop

- Static version of the website hero light (no rings) behind the dashboard (`--app-glow` in `globals.css`), both themes. Lint passed; not visually checked.

## 2026-12-26: header avatar and blue accents

- Header profile button shows the avatar only (name is in the panel). Purple removed from website, dark tokens and avatar colours. Typecheck and lint passed; not visually checked.

## 2026-12-26: auth backdrop

- Grainient replaced by a navy and blue-beam CSS backdrop. The profile popover under the header avatar was already in the tree (changed 16:50 outside this step); typecheck and lint pass. Not visually checked.

## 2026-12-26: slow theme change on website

- `Backdrop` remounted Grainient per theme (new WebGL context and shader compile inside the transition). Removed the `key`; colours now update in place. Typecheck and lint passed; speed not measured.

## 2026-12-26: lighter auth artwork

- Auth column now uses `blue-timeline-transparent.webp` (animated) and `.avif` (reduced motion), made with the installed `sharp`. Originals kept; no new dependencies.

## 2026-12-26: preview auto-advance

- The website preview moves to the next screen every 2s, inside the same iframe (history.replaceState, no reload). Pauses on mouse hover, off screen and with reduced motion. Typecheck and lint passed; not visually checked.

## 2026-12-26: light board contrast

- Light tokens: white cards, bluish canvas and columns, stronger border; columns have a border and shadow in light mode. Dark unchanged. Lint passed; not visually checked.

## 2026-12-26: company pages

- `/privacy`, `/terms`, `/about`, `/contact`, linked from the website footer only. Drafts, not legally reviewed. Set `CONTACT_EMAIL` in `_components/page-text.tsx`; company name and country still to add. Account deletion is promised by request only (no in-app feature). Typecheck and lint passed; not visually checked.

## 2026-12-26: task panel layout

- Task dialog widened to max-w-6xl; comments and activity on the right, properties and actions at the foot of the left column. Typecheck and lint passed; not visually checked.

## 2026-12-26: task title banner

- `DialogContent banner`: large task title on a tinted band with the project as a tag. Delete button now sits in the action row. Typecheck and lint passed; not visually checked.

## 2026-12-26: task panel scrolling

- Comment and activity lists scroll inside the task dialog (40vh and 12rem). Typecheck and lint passed; not visually checked.

## 2026-12-26: task panel centred

- Task dialog is centred at 92vh, title and project on one row, tighter spacing. Typecheck and lint passed; not visually checked.

## 2026-12-26: task panel centred

- Task dialog is centred at 92vh, title and project on one row, tighter spacing. Typecheck and lint passed; not visually checked.

## 2026-12-26: task panel auto height

- Height follows content (max 90vh), comments fill the right column and scroll, activity moved under the left column actions. Typecheck and lint passed; not visually checked.

## 2026-12-26: comment editor

- Comments: bold/italic/list toolbar, image and document attach. Files are saved as task attachments (2 MB each) and linked from the comment by a `📎 name` line; deleting the file leaves the line as text. Typecheck and lint passed; upload not tested in a browser.

## 2026-12-26: checklist and editor toolbar

- Checklist items can be ticked in the task view by anyone who can write; adding and removing stays in edit. Smaller comment toolbar. Typecheck and lint passed; not clicked through in a browser.

## 2026-12-26: renamed to TrueTeams

- UI text, emails, translations, docs and package names (`@trueteams/*`). Kept: database/role names (`worklane_*`), applied migrations, `infrastructure/database`, browser storage keys, Render service name, repo and folder names, past reports. Backup: `../Worklane-backups/pre-rename-2026-12-26.tar.gz`. Typecheck, lint and tests passed; dev servers need a restart.

## 2026-12-26: database renamed

- Local Postgres: databases `trueteams*`, roles `trueteams_*`, volume `database_trueteams_pgdata` (old volume `database_worklane_pgdata` kept). Foundation migration checksum updated locally. Owner role password reset to the value in `infrastructure/database/.env`.
- **Neon staging still has `worklane_*` roles** (`apps/api/.env.staging`). Rename them there before deploying any new migration.
- Backup: `../Worklane-backups/db-pre-rename-2026-12-26.sql.gz`.

## 2026-12-26: cPanel readiness check (nothing deployed)

- `pnpm build` passed; `require()` of `apps/api/dist/app.js` passed on local Node 26 (Passenger loads apps with require; needs server Node 20.19+).
- Open before deploy: PostgreSQL location and version (16+ for `setup-hosted-db.mjs`, local is 17); `workspace:*` means cPanel's npm install cannot be used, use pnpm over SSH or upload a prepared build; set `NEXT_PUBLIC_API_BASE_URL` and `API_PROXY_URL` before the web build; run one API instance (email queue and rate limits are in memory).
- `apps/web/server.js` reads `HOSTNAME`, which Linux may set to the machine name when run outside Passenger.

## 2026-12-26: logo

- `components/logo.tsx` on website header/footer and auth pages; monogram on the loading splash, favicon.ico, icon.svg and apple-icon.png. `public/Trueteams Logo Dark.svg` is a white-lettering copy of the logo. Not visually checked in a browser.
- Dashboard: the sidebar workspace button shows the monogram (switcher unchanged); no logo in the header.
- Dark mode uses all-white logo and monogram (`* Dark.svg` files).
