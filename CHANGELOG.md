# Changelog

## Unreleased

- Words straight on the page turn white over a dark background picture and black over a bright one, overlay included. Settings, Appearance has Auto, Black and White for it; Auto is the default.
- After "Add task" on the Overview you can type at once: the page no longer takes the cursor out of the new card's form.
- The form for a new card glows twice when it opens and keeps a focus ring while you write.
- Editing a card puts the cursor in its name, and the chat's message box shows the same focus ring as other fields.
- "Add task" on the Overview opens the board of the project used last, with the form for a new card open in To do.
- The Customize button is gone from the Overview; everyone sees all of its parts, also those hidden before.
- The cards of the Overview are frosted glass, and three graphs show the workspace's completed tasks of the last 14 days, work due in the next 14 and tasks by status.
- New Overview: four tiles count your overdue, due today, next 7 days and completed tasks and filter "My tasks"; projects show a progress ring, late tasks and their people; the team card shows workload as bars.
- A single chat message can be edited by its sender in the message box, deleted for everyone by its sender, or deleted from your own view by anyone. Edited messages say so. Needs migration 20270102000100_message_edits.
- New messages and teammates' work on tasks are announced at the top right, under the header, with a button to open them. All short messages of the app now appear there.
- Direct, Teams and Archived show how many unread messages wait there, and so does each conversation. "Mark all as read" clears every conversation.
- Project icons are round everywhere, project colours match the app's own, and team members in the project form are round pills.
- An "Invite People" button above the board leads owners and admins to the invitation form.
- An "Add Team Member" button beside the team above the board adds people to the open project.
- Projects can have a picture: chosen in the new and edit project forms, cropped to a 128px square in the browser and shown wherever the project's mark is. Save buttons show a spinner while they work, and saves that leave no trace on the page (profile, preferences, workspace, projects, layout, dates, deletions) are confirmed with a short message. Needs migration 20270102000000_project_images.
- A finished card shows a green tick instead of the word Done, and "Late 2d" in turn with the date if it was finished after its due date.
- A card that is past its due date shows the date and an "Overdue" badge in turn, two seconds each. The badge says for how long: 5m, 3h, 2d or 1mo.
- The lists of the board have an even shadow on all four sides, no longer cut off at the edges of the board.
- The space below the cards of a board list is as wide as beside them (7px instead of 13px), so their corners run parallel to the list's.
- Corners follow one rule: what lies inside a surface is as round as the surface less the distance between them, so both curves run parallel, as cards in a list of the board (18px and 11px).
- The logo mark keeps its own colours in dark mode too: on white in the sidebar, straight on the page while loading.
- The name of a page stands in a pill of its own with the page's icon, readable on any background.
- The date is no longer at the top of each page; it is a badge beside the project's name in the header, on wide windows.
- Dark mode uses the same colours as light mode for the open page, the open tab, counts and stage names, and the lists of the board are solid instead of see-through.
- Cards on the board have a soft shadow above as well as below.
- The Filter button above the board has a surface of its own, so it shows on any background.
- The app's background reaches the right edge of the window. The page's own scrollbar, whose place showed as an empty strip, is hidden; the page scrolls as before.
- New blues in light mode: royal `#02457a` for main buttons, links and what is selected, navy `#001b48` in charts and on grey highlights, and soft blue `#018abe`. The pale ice blue is gone: surfaces are white, highlights and avatars light grey. Main buttons are the same in both modes: royal blue, and `#1b2f52` under the pointer.
- Lists on the board are white in light mode, with very light grey cards (`#f7f8fa`). Cards that are late or due soon no longer have a red border or blink; the date on the card is still red when late and orange today.
- Cards on the board are 12px apart instead of 6px, shadows have a crisp edge and a soft depth, so white cards and icons stand out on white.
- No more outlines in the app: cards, lists, buttons, menus, dialogs and the sidebar stand out by one small, soft shadow, and what floats by a larger one. Text fields, what is selected, and the lines between rows of a table keep theirs.
- The sidebar is see-through, so the background shows between its round icons, and the page starts 16px beside it, so they do not run into headings.
- Settings, Appearance has handles for a background picture: blur, overlay, any overlay colour, and black or white page text, apart for light and dark mode. The page follows as they move.
- The background of the app can be changed in Settings, Appearance: the default or up to three pictures of your own. The default is slowly rolling waves, grey in light mode and navy in dark mode; they stand still while a card is dragged, on phones and with reduced motion. Pictures are made smaller and turned into WebP (JPEG in browsers that cannot write WebP) before they are sent.
- "Send Invitation" on the Team page is a paper plane: it folds while the invitation is sent, flies off, and the button says "Sent", or "Try again" if that failed.
- The pill above the board and the one in Messages have a rubber thumb: it stretches to the new choice, and can be dragged or flicked there.
- The sidebar's round icons move like jelly: the open page's icon swells and the ones around it spring aside. Nothing moves with reduced motion.
- New light mode colours for the app and the sign-in forms: a near-white page, lighter lists and borders, pure white cards and a clearer blue. The design system page shows the app's colours. Dark mode and the website are unchanged.
- The design system page is back in the sidebar, above Theme.
- Icons in the sidebar and the bell show live red counts. Overview: your tasks due today or late. Kanban board: your open cards in the open project. QA: open issues assigned to you. Documents, Activity, Team and Projects: what is new since you last opened the page on this device. The bell shows the number of unread notifications instead of a dot. No count is shown at zero.
- A sidebar icon opens into a blue pill with its name on hover or keyboard focus, with the icon in a circle, white in light mode and navy in dark mode. It opens over the page, which does not move. This replaces the small hint beside the icon.
- The sidebar has the same space on both sides, 10px, and so does the page beside it. The gap to the page was 21px. This holds for every page and for the loading screen.
- Icons in buttons, links and menus move on hover and keyboard focus, except on the board. Icons that stand for a state turn into the next one: light and dark, show password, start and stop timer, the messaging arrow, the website's menu button, and copy on the design page. They look as before at rest, and stay still with reduced motion.
- A new card and a sent message show at once, a little faded, and are saved in the background. The form and the message box are free right away for the next one. One that could not be saved stays in place with the reason, "Try again" and "Remove". The "Create task" button of the Add task dialog shows that it is working.
- Fixed: a card dropped right after a quick move started its landing from where the pointer had been, up to 330px away. The dragged card now stays under the pointer, no longer vanishes for a moment when picked up, and lands in its place when the list scrolls or another card is dropped meanwhile.
- The board drags cards with Atlassian's Pragmatic drag and drop instead of dnd-kit. Boards with many cards drag much faster, long lists scroll while a card is held at their edge, and two quick moves no longer make the second card jump back for a moment. On phones a card is picked up with a long press.
- Smoother dragging on the board: a card no longer jumps back while crossing the space between two lists, is no longer cut off at a list's edge as it settles, and lands in the right place in a scrolled list. Cards making room move without hesitating. After the window is resized, cards no longer slide over from their old places when a drag starts, and only the lists a card leaves or enters render. A list a card is dragged into no longer gains a scrollbar midway, which made its cards narrower, and its cards slide apart from the start instead of jumping. Cards the dragged one passes over no longer show their hover buttons.
- Board lists are as tall as their cards, up to the bottom of the screen, where they start to scroll. A card can still be dropped below a short list.
- "Add Another List" on the board is a small + button that shows its name on hover or keyboard focus.
- Lists on the board are 320px wide on every screen, instead of a quarter of the board.
- Every page in the app now uses the full width of the window, in line with the header. Settings, Reports, Team and the others no longer stop at a fixed width.
- The board, chats and dialogs render only when something they show changes. Opening a task, a chat or the messaging list, a refresh with nothing new, and a short message in the corner no longer render every card again. Starting or stopping a timer renders only the card it is on.
- Error messages, tabs, person popups, boxes, badges, counts, tooltips, file rows and search fields each come from one shared component, so they look the same everywhere. The Settings theme names now follow the chosen language.
- The board no longer shows the project's description above its tabs; it stays on the Projects page.
- The header is the same on every page: it always names the open project, or the last one, with its progress. The header and sidebar no longer render again for changes they do not show.
- The board, Time and Calendar always show one project: "All projects" is gone from the project menu, and the board opens at the project used last. New cards go to the open project. A person's task counts are of that project. Documents in the sidebar and Deadlines from the Overview still cover the whole workspace.
- New card editor: priority, dates, description, checklist, files and people appear where the finished card shows them. Press one to change it. The description, checklist and file editors close when you are done, and an emptied one leaves the card. Closing the editor is smooth.
- Card menu: "Mark in review" for cards in progress, and "Mark complete" closes the menu or task details at once and shows the card flying to Done.
- Board cards: the assigned people stay in place on hover, and the timer and delete slide out to their left.
- The Viewer role is removed. Workspaces have owners, admins and members; existing viewers become members and can edit. Needs a database migration before deploy.
- The Overview page is back in the sidebar; the board stays the first page.
- Documents, Time, Calendar and Deadlines stay in the project that is open, also when another project is chosen.
- Closing a task or new-task form with unsaved changes asks first. Deleting asks in the app's own dialog instead of the browser's.
- Task details: status, priority and dates are at the top and change in place.
- Board filters open in one step, and the Filter button shows how many are on. Phones show the team filter too.
- Phones: the menu shows names beside its icons, and card buttons are larger and clear of the dates.
- A document opens in its place in the list. Project and team menus open on a press, not on hover. Text fields have a clearer border.
- Fixed: activity by someone who left the workspace, or on a deleted task, no longer breaks the notifications.
- More messages follow the chosen language.
- The profile menu has one light and dark button; Settings keeps Light, Dark and System.
- Sign in or sign up with Google or GitHub, once the server has their settings. An existing account with the same email is joined only when the email is confirmed on both sides.
- Pressing a person's picture on a card, a comment, a notification or the team list shows their role and task counts, with a button that opens a direct chat. Pressing a count shows just those cards on the board, which has a new status filter.
- Board cards show the start and due dates in a shorter form.
- Fixed: the board no longer touches the filter bar, and a name shown over a card is not cut off at the edge of its list.
- The board reaches the bottom of the screen, and gets shorter only when its lists need the sideways scrollbar.
- Fixed: an error on the sign-in page when the browser filled in the email and password.
- The loading screen shows the logo filling and emptying like a bottle, without the spinning circle.
- The sidebar and header have no background; their controls are round buttons floating on the page.
- Light mode of the dashboard and the sign-in pages: a near-white page, cool grey lists, white cards and buttons, and one blue. The navy column of the sign-in pages is unchanged. The website and dark mode are unchanged.
- The header and board are sleeker: smaller, lighter controls, tabs, team pictures, filter bar, lists, cards and forms, with less space between them.
- Board list names are coloured badges.
- Finished board cards have a green Done badge and border, and their title is struck through.
- Unfinished board cards have a light red border that pulses when due today or tomorrow, and a steady red one when late.
- Board cards: the description, checklist, file and comment icons open the task at that part, which blinks twice.
- Account pages: buttons show progress until the next page opens, messages are clearer and sit at the field they concern, and each password box has its own show button. The artwork fits short screens.
- Development: the build cache no longer stores development output and has a size and age limit. `pnpm storage:report`, `pnpm clean:preview` and `pnpm clean` show and remove generated files. Documented in docs/devops/storage.md.
- Fixed: a change that was saved is no longer shown as failed when only the refresh after it fails, and a lost answer is no longer an invitation to send it twice.
- Fixed: saving a task, document or issue that someone else changed after you opened it is refused, instead of replacing their work.
- Fixed: the app refuses a web page or broken answer in place of data and offers a retry; a failed background refresh keeps the screen as it is.
- API: responses follow published schemas; malformed input is a 400 and an unreachable database a 503, all in one error format. Unknown query parameters are now refused. Documented in docs/api.
- Smaller saves: most changes apply the server's answer instead of loading the whole workspace again.
- Internal: smaller modules, shared UI components and design tokens, and the first web tests. No change to how the app looks or behaves.
- Fixed: a file preview could briefly show the previous file or its error when switching files. Dates no longer slip a day in time zones that once skipped one.
- Development needs Node.js 22.18 or newer in the 22 line, or 24 or newer.

- Loading screens end with a retry instead of waiting for ever. Pages are revalidated on each visit.

- Invitations: requests now time out, the invitation page explains expired, withdrawn, used or wrong-account links with a retry or a way back, members who reopen a link go to the workspace, and the link survives switching between sign-in and sign-up.

- Reduced shared-host deployment work and staggered Passenger restart requests. Added a thread headroom check and release-specific rollback guard.
- Limited production database and mail concurrency, bounded snapshot activity reads and paused hidden-tab chat polling. Collapsed chat refreshes every 15 seconds and presence expires when the tab remains hidden.

- Owners and admins can now delete a task, from the card menu or the task details. Its comments, files, checklist, activity and logged time go with it; linked issues stay without the link.

- Added a language choice to the web app (English, Arabic, German, Spanish, French) with right-to-left layout for Arabic, using react-i18next. The choice is kept in the browser.

- Added a per-member performance report on the Team page (completed, on time, overdue, open, time logged), and history of list and due date changes. — Category 01 foundation

- Own lists can be renamed or deleted by their creator or the workspace owner; a deleted list's cards move to To do.
- Fixed: the database refused cards in a project's own list (migration 20261224000400_list_owners).

- Established the pnpm/Turborepo workspace with Next.js web, NestJS API, and shared types, validation, and API contracts packages.
- Added PostgreSQL reference infrastructure and security, testing, operations, and inactive CI-template documentation for integration review.
- Added centralized product, architecture, task, handoff, design, and technical debt documentation.
- Corrected default function privilege setup to execute in the target application database and reconciled role login documentation with SQL behavior.
- No business features, authentication, production database models, or deployment workflows are implemented.

## Unreleased — Category 02-A

- Added a responsive design system preview, Geist typography, central Tailwind theme tokens and a light, dark and system selector.
- Added reusable form, menu, dialog, tooltip, notification and loading components using the existing web dependencies.

## Unreleased — Categories 03 and 04

- Added responsive navigation, workspace switching, project views, search, notifications and profile appearance controls.
- Moved the component library to /design-system and made the personalized dashboard the home page.
- Added local demo tasks, project progress, deadlines, activity, team workload and widget visibility preferences.
- Fixed dropdown dismissal and active navigation styling. Added workspace and view selection to the URL.

## Unreleased — Category 05-A

- Added Kanban board navigation and four task stages with drag handles, keyboard movement, inline editing, filters and sorting.
- Added labels, priority and assignee controls to board cards. The dashboard and board share stored tasks and completion state.
- Changed light navigation to a white surface with a mint selection.

## Unreleased — Category 06-A

- Replaced the task summary dialog with responsive, lazy-loaded task details shared by board and dashboard entry points.
- Added editable task properties and description, checklist creation/completion/removal, comments and task activity.
- Preserved collaboration data during board edits and added defaults for older saved demo tasks. Save failures retain drafts with inline feedback.
- Added a shared textarea primitive and optional dialog width styling. No dependencies added; checks not run by owner instruction.

## Unreleased — QA fixes for Categories 02–06

- Fixed saving descriptions and posting comments.
- Damaged or incomplete saved data now gets defaults or a reset option instead of crashing.
- Open dialogs and tasks are part of the URL, so Back closes them and refresh keeps them.
- Added inline save and validation errors, focus handling, view announcements, tooltip semantics and cross-tab refresh.
- Fixed the lint and typecheck failures.

## Unreleased — Category 07-A

- Added a Projects view to create, edit, archive, restore and delete projects.
- Added a Settings view to create, rename and delete workspaces.
- Archived projects are hidden from navigation and new-task pickers; their tasks stay visible.
- The error page now resets only the current workspace.

## Unreleased — Categories 08-A to 08-C

- Added a task table and list with sorting, filters, column choice, selection and bulk updates.
- Added month and week calendar views with due-date editing.
- Added a project timeline with start dates and schedule editing.

## Unreleased — Categories 08-D to 08-J

- Added a team directory with demo invitations and a full notifications screen.
- Added text documents, a task timer with manual entries and a weekly timesheet, and reports.
- Added manual issue and test-case tracking, plus profile and notification preferences.

## Unreleased — Categories 10-A to 10-E

- Added email and password accounts, workspaces, roles and invitations with Better Auth.
- Added a tenant-scoped projects and tasks API with validation, rate limiting and request logs.

## Unreleased — account screens

- Added design-only sign-in, sign-up, password and invitation screens and a 404 page.

## Unreleased — QA fixes and Category 10-F

- Fixed project deletion with linked records, Timeline focus, the display-name field, Kanban page scrolling and the account-screen preview notice.
- Added comment, subtask and notification endpoints.

## Unreleased — Category 10-G

- Added endpoints for documents, time tracking, issues, test cases and report summaries.

## Unreleased — Categories 10-H and 10-I

- Added background email jobs with retries and graceful shutdown.
- Hardened logging, auth request size, headers and proxy handling, and added API tests.

## Unreleased — Category 11 database

- Added PostgreSQL storage with Prisma, migrations and row-level security.

- Connected the web app and account screens to the API; added the workspace snapshot endpoint.

Category 11 QA fixes (C11-01 to C11-10): honest forgot-password message without SMTP, timer refusal names the other workspace, account and team screen fixes, malformed invitation ids return 400.

Category 11: development seed, and backup/restore scripts fixed and drilled locally.

## Unreleased — Messaging

- Added a whole-team chat and private one-to-one messages, with sidebar entries, a messages table with row-level security, and API tests.

## Unreleased — Navigation simplification

- Removed the sidebar panel; projects are now chosen from a header picker (a single project shows its name).
- Moved the team member avatars next to the board Filter button.
- Hid the Table and List task views for now.
- Projects now have their own team members, added from the project form or the team list in the board.
- Simpler Trello-style board cards, a title-only Add card box at the top of each column, and new cards appear first.
- The Add card box assigns people with @ and adds details with /. Cards show priority and start date, and a task can have several assignees. Labels are no longer shown.
- Replaced the Messages page with a corner messaging dock: conversation list, New message picker and a floating chat window.
- Messages can carry a photo, GIF or file up to 2 MB. Conversations can be marked unread, starred, muted, archived or deleted from your own view.
- Chat shows who is online or when they were last active, whether a private message was seen, and an animation while someone is typing.
- One rounded, soft style across the app: pill buttons, fields and segmented tabs, larger panel corners and softer menus and dialogs.
- Tasks can keep images and documents up to 2 MB, added from the new card box or the task page. The header project menu has a button for a new project.

## Unreleased — Board lists and interface refresh

- Each project can add its own board lists (needs migration 20261224000300_project_lists).
- Added the messaging dock, task files, shared assignees and a full task edit form.
- New blue light theme, pill tabs, smoother transitions and wider board layouts.
