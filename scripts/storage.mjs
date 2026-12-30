// Shows what uses disk space in this project, and removes generated files.
//   pnpm storage:report     read-only
//   pnpm clean:preview      lists what would be removed
//   pnpm clean              removes it
// Never runs by itself: no other script, build or deploy calls it.
// node_modules is left to pnpm (`pnpm pm clean`). See docs/devops/storage.md.
import { execFileSync } from "node:child_process"
import {
  lstatSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
} from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

/** The only paths `clean` may remove. Each one is rebuilt by `pnpm build`. */
export const GENERATED = [
  ".turbo",
  "tsconfig.tsbuildinfo",
  "deploy-output/release",
  "apps/api/.turbo",
  "apps/api/dist",
  "apps/api/src/generated",
  "apps/api/tsconfig.tsbuildinfo",
  "apps/api/tsconfig.build.tsbuildinfo",
  "apps/web/.next",
  "apps/web/.turbo",
  "apps/web/tsconfig.tsbuildinfo",
  ...["api-contracts", "types", "validation"].flatMap((name) => [
    `packages/${name}/.turbo`,
    `packages/${name}/dist`,
    `packages/${name}/tsconfig.tsbuildinfo`,
  ]),
]

const stat = (path) => lstatSync(path, { throwIfNoEntry: false })
export const megabytes = (bytes) => (bytes / 1024 ** 2).toFixed(1) + " MB"

/**
 * Size of a file or folder. Links and junctions are not followed. A file with
 * several names (pnpm hard links packages to its store) counts once per `seen`;
 * `own` leaves those files out, since deleting one name frees nothing.
 */
export function measure(path, seen = new Set()) {
  const total = { size: 0, own: 0, files: 0 }
  const info = stat(path)
  if (!info || info.isSymbolicLink()) return total
  if (info.isDirectory()) {
    for (const name of readdirSync(path)) {
      const part = measure(join(path, name), seen)
      total.size += part.size
      total.own += part.own
      total.files += part.files
    }
    return total
  }
  if (info.nlink > 1) {
    const { dev, ino } = lstatSync(path, { bigint: true })
    const id = `${dev}:${ino}`
    if (seen.has(id)) return total
    seen.add(id)
  } else total.own = info.size
  total.size = info.size
  total.files = 1
  return total
}

/** Every top-level entry, with the apps opened up, and the total. */
export function report(root) {
  const seen = new Set()
  const paths = readdirSync(root).flatMap((name) =>
    name === "apps"
      ? readdirSync(join(root, name)).map((app) => `${name}/${app}`)
      : [name]
  )
  const rows = paths.map((path) => ({
    path,
    ...measure(join(root, path), seen),
  }))
  const sum = (key) => rows.reduce((total, row) => total + row[key], 0)
  return {
    rows: rows.sort((a, b) => b.size - a.size),
    size: sum("size"),
    own: sum("own"),
    files: sum("files"),
  }
}

/** The process id of a running `next dev`, which records it in a lock file. */
export function runningDevServer(root) {
  try {
    const { pid } = JSON.parse(
      readFileSync(join(root, "apps/web/.next/dev/lock"), "utf8")
    )
    process.kill(pid, 0)
    return pid
  } catch (error) {
    // EPERM: the process exists but belongs to someone else.
    return error.code === "EPERM" ? "unknown" : null
  }
}

/** Why a path must be kept, or null when it is safe to remove. */
export function refusal(root, path) {
  const full = resolve(root, path)
  if (stat(full).isSymbolicLink()) return "is a link"
  // A linked parent folder would lead the removal outside the project.
  if (
    realpathSync(dirname(full)) !== resolve(realpathSync(root), dirname(path))
  )
    return "its folder is a link"
  const tracked = execFileSync("git", ["ls-files", "--", path], {
    cwd: root,
    encoding: "utf8",
  })
  return tracked ? "holds files that are in Git" : null
}

/** Removes the generated paths, or only lists them. Returns false on trouble. */
export function clean(root, { dryRun = false, log = console.log } = {}) {
  const pid = runningDevServer(root)
  if (pid && !dryRun) {
    log(`Nothing removed: the dev server is running (process ${pid}).`)
    log("Stop `pnpm dev` first, then run this again.")
    return false
  }
  let freed = 0
  let ok = true
  for (const path of GENERATED.filter((path) => stat(join(root, path)))) {
    const reason = refusal(root, path)
    if (reason) {
      log(`kept          ${path} (${reason})`)
      ok = false
      continue
    }
    const { own } = measure(join(root, path))
    try {
      if (!dryRun) rmSync(join(root, path), { recursive: true, maxRetries: 3 })
      log(
        `${dryRun ? "would remove" : "removed     "}  ${path} (${megabytes(own)})`
      )
      freed += own
    } catch (error) {
      log(`failed        ${path} (${error.code})`)
      ok = false
    }
  }
  log(`${dryRun ? "Would free" : "Freed"} ${megabytes(freed)}.`)
  if (dryRun && pid)
    log(`Stop the dev server (process ${pid}) before cleaning.`)
  return ok
}

function printReport(root) {
  const { rows, size, own, files } = report(root)
  const line = (a, b, c, d) =>
    console.log(`${a.padStart(12)} ${b.padStart(12)} ${c.padStart(9)}  ${d}`)
  line("Size", "Not shared", "Files", "Path")
  for (const row of rows.filter((row) => row.size >= 1024 ** 2 / 10))
    line(megabytes(row.size), megabytes(row.own), `${row.files}`, row.path)
  line(megabytes(size), megabytes(own), `${files}`, "Total")
  console.log(
    "\nNot shared: what deleting would free. The rest is hard linked to the pnpm store."
  )
}

if (process.argv[1] && import.meta.filename === realpathSync(process.argv[1])) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
  const [command, ...options] = process.argv.slice(2)
  const unknown = options.filter((option) => option !== "--dry-run")
  if (command === "report" && !options.length) printReport(root)
  else if (command === "clean" && !unknown.length)
    process.exitCode = clean(root, { dryRun: options.length > 0 }) ? 0 : 1
  else {
    console.error("usage: node scripts/storage.mjs report | clean [--dry-run]")
    process.exitCode = 2
  }
}
