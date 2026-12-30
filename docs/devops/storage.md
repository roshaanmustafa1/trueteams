# Disk space and generated files

A fresh install, build and test cycle needs about 1.1 GB, and about 1.5 GB after days of development. Most of it is `node_modules`, which pnpm hard links to its store. Explorer counts hard linked files in full every time, so use `pnpm storage:report`.

In December 2026 the project reached 19 GB. Next.js 16 keeps development output in `apps/web/.next/dev`, and every Turborepo build archived it, up to 578 MB each time, with no limit on the cache.

## Commands

Run them from the repository root.

| Command               | What it does                                                                                    |
| --------------------- | ----------------------------------------------------------------------------------------------- |
| `pnpm storage:report` | Read-only. Size of each folder and how much deleting it would free                              |
| `pnpm clean:preview`  | Lists what `pnpm clean` would remove                                                            |
| `pnpm clean`          | Removes the generated folders below, except `node_modules`. Follow with `pnpm build`            |
| `pnpm pm clean`       | pnpm's own command: removes `node_modules` everywhere. Follow with `pnpm install`               |
| `pnpm store prune`    | pnpm's own command: removes packages no project on this computer uses. Occasionally, not weekly |

- Stop `pnpm dev` first. `pnpm clean` refuses to run beside `next dev`, but it cannot see an API started on its own.
- In `apps/*` and `packages/*`, `pnpm clean` is pnpm's own command and removes `node_modules`.
- `pnpm clean` works from a fixed list in `scripts/storage.mjs`. It does not follow links or junctions, and keeps any folder that holds files tracked by Git. Nothing runs it automatically.

## Generated folders

| Path                               | Made by                      | Kept for                                                                        |
| ---------------------------------- | ---------------------------- | ------------------------------------------------------------------------------- |
| `.turbo/cache`                     | Turborepo                    | 7 days and 2 GB at most (`turbo.json`), enforced at the start of each turbo run |
| `apps/web/.next`                   | `next build`, `next dev`     | Replaced by each build; `dev` and `cache` grow with use, clean when over 1 GB   |
| `apps/api/dist`, `packages/*/dist` | `nest build`, `tsc`          | Replaced by each build                                                          |
| `apps/api/src/generated`           | `prisma generate`            | Replaced by each build                                                          |
| `*/.turbo/*.log`, `.next/dev/logs` | Turborepo, `next dev`        | Turborepo's are overwritten by the next run; the other goes with `.next`        |
| `*.tsbuildinfo`                    | TypeScript                   | Replaced by each build                                                          |
| `deploy-output/release`            | `scripts/package-deploy.mjs` | Replaced by each packaging run. Delete after a local check; CI makes its own    |
| `node_modules`                     | pnpm                         | Follows the lockfile                                                            |

The apps log to standard output, so there are no application log files to rotate.

## Never delete

- `.git`, branches, stashes and untracked work. Never run `git clean`.
- `.env*` files, `pnpm-lock.yaml`, manifests and configuration.
- `apps/api/prisma/migrations`, `infrastructure`, the Docker volume of the local database, and backups. Uploaded files are stored in the database.
- `docs`, completion reports and review packages, until the owner says so.

## Test and review artifacts

- Screenshots, recordings, browser profiles and extra builds go in a temporary folder outside the repository, and are deleted when the run ends.
- Evidence for a review goes in `../trueteams-review-<phase>`: results, logs, screenshots and the scripts. Not `.next`, `node_modules` or browser profiles. Keep it until the owner accepts the review.
- A new Edge profile signs in with the Windows account by itself and copies saved passwords. Start Edge with `--disable-sync --disable-features=msImplicitSignin,msEdgeAccountSignin` (checked on 30 December 2026: no account, no passwords; `--inprivate` still signs in), delete the profile after the browser has closed, check that it is gone, and never put one in a review package.

## Rules for coding agents

1. Run `pnpm storage:report` before and after a task that builds or tests repeatedly, and mention a growth of more than 500 MB.
2. Clean with the commands above, not with a recursive delete. Delete elsewhere only what you created in the same task.
3. Generated files never sit beside source code. When a tool gets a new output folder, add it to `.gitignore`, to `turbo.json` if a cached task writes it, and to the list in `scripts/storage.mjs`.
4. If the purpose of a file is unclear, keep it and ask.

References: [Turborepo configuration](https://turborepo.dev/docs/reference/configuration), [Next.js file system cache](https://nextjs.org/docs/app/api-reference/config/next-config-js/turbopackFileSystemCache), [pnpm clean](https://pnpm.io/cli/clean), [pnpm store](https://pnpm.io/cli/store).
