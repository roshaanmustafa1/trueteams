# TrueTeams Architecture

## Implemented foundation

The repository is a pnpm/Turborepo monorepo. `apps/web` owns the Next.js App Router UI. `apps/api` owns the NestJS HTTP API: authentication, workspaces, projects, tasks, chat, records and reports. `packages/types`, `packages/validation`, and `packages/api-contracts` are framework-independent shared packages. Root configuration owns workspace scripts, TypeScript defaults, linting, formatting, and task orchestration.

The API stores its data in PostgreSQL through Prisma (`apps/api/prisma`), with row-level security per workspace; without a database URL it runs on memory for development. Production is deployed to cPanel by `.github/workflows/deploy-production.yml` on every push to `main`. Assets in `infrastructure/database` are bootstrap and reference material, and `infrastructure/ci-templates` is not active.

Both sides share the contracts in `packages/api-contracts`: Zod schemas for input, answers and errors, with the types inferred from them. Rules, routes and versioning are in [docs/api](docs/api/README.md).

## Web dashboard

The App Router serves the dashboard at `/` and design examples at `/design-system`. Under `apps/web/features/dashboard`, layout handles navigation, panels handle interactions and widgets render workspace data. The URL selects workspace and project or section. The provider resolves workspace IDs against its available demo workspaces.

`model.ts` defines DashboardProvider. `api-provider.ts` implements it over the API: `api-snapshot.ts` maps what is read, `api-changes.ts` sends each change and `api-preferences.ts` keeps device settings. `features/api/client.ts` is the only place that calls the API: each call names the schema, 204 or file it expects, and nothing is retried. `demo-provider.ts` implements it in localStorage, with fictional data, when no API address is built in. Authorization and tenant isolation are enforced on the server.

## Planned boundaries

- Web routes compose feature modules; reusable UI and design primitives remain separate from feature behavior.
- Feature data access uses typed provider interfaces. Demo and API providers implement the same contracts.
- NestJS modules own business/API concerns. Shared packages may define transport contracts and validation schemas but must not import either application.
- PostgreSQL is the system of record. Prisma migrations own the schema, including the SQL for policies that Prisma does not represent.
- Tenant identity is derived and authorized server-side, then propagated through application/database boundaries. RLS policies must be tested with non-owner application roles before production use.
- Realtime delivery is planned behind API/domain events and tenant-scoped channels. Provider/protocol selection is open.
- A future React Native/Expo client should consume stable API contracts and shared domain types, not web UI packages.

## Repository map

```text
apps/web/                  Next.js web application
apps/api/                  NestJS API
packages/types/            Shared domain primitives
packages/validation/       Shared runtime validation
packages/api-contracts/    Shared API DTOs and errors
docs/                      Product, architecture, security, testing, operations
infrastructure/database/  PostgreSQL bootstrap and reference assets
infrastructure/ci-templates/ Inactive CI templates
```

## Where shared code lives

- `apps/web/lib`: helpers without React (`files.ts`, `theme-transition.ts`, `i18n/`). Translations are split by area in `lib/i18n/messages/`; a key belongs in one file only.
- `apps/web/hooks`: hooks used by more than one feature.
- `apps/web/components/ui`: design primitives. `apps/web/components`: shared pieces built from them.
- `apps/web/features/<area>`: everything that belongs to one area.
- `apps/api/src/work`: one service per concern (projects, tasks, task details, chat, notifications). `work-access.ts` holds the lookups and activity log they share.
- `apps/api/src/common`: guards, HTTP helpers, paging and uploads.

## Kanban board

`apps/web/features/kanban` uses the workspace provider. The demo provider fills missing fields on older tasks when reading them and persists the updated shape on the next save. Manual order follows the stored task array. Filters and sort options only change presentation. Moving a task to Done sets its completion flag. Reopening from the dashboard returns it to To do.

Drag by the grip or focus it and use Left and Right to change stage. In Manual order, Up and Down change position within a stage. The pencil opens the inline editor. Escape cancels an edit.

## Task details and collaboration

`apps/web/features/tasks` owns task detail sections and demo collaboration mutations. Dashboard panels lazy-load the detail view and look up the selected task in current provider state. Properties, description, checklist, comments and activity remain separate components; a shared action hook handles pending state and persistent errors. Reusable textarea and dialog surfaces live in `components/ui`.

Typed workspace changes drive both dashboard and detail updates. The demo provider attributes comments to the current viewer and records activity only after a valid mutation; localStorage writes must succeed before updated state is returned. Older tasks receive empty collaboration fields on load. Checklist items are lightweight task steps, not independently assigned tasks. Comments are plain text; production permissions, realtime delivery, attachments and mentions are not implemented.
