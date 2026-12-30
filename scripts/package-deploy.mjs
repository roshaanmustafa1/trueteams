// Package TrueTeams for the WHM/cPanel deploy (used by GitHub Actions,
// runnable locally too). Run AFTER `pnpm build`:
//   node scripts/package-deploy.mjs
// Output: deploy-output/release/{api,web,tsconfig.base.json}
// No node_modules and no .env files are shipped: the server installs
// dependencies in its nodevenv, and runtime env lives in cPanel.
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { join } from "node:path"

const root = process.cwd()
const out = join(root, "deploy-output", "release")
const PACKAGES = ["api-contracts", "types", "validation"]

function fail(msg) {
  console.error(`package-deploy: ${msg}`)
  process.exit(1)
}

for (const p of [
  "apps/api/dist/main.js",
  "apps/api/dist/generated/prisma/client.js",
  "apps/web/.next/BUILD_ID",
  "apps/web/server.js",
  ...PACKAGES.map((n) => `packages/${n}/dist/index.js`),
]) {
  if (!existsSync(join(root, p))) fail(`missing ${p} - run pnpm build first`)
}

rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })

const skip = (src) => {
  const parts = src.split(/[\\/]/)
  if (parts.includes("node_modules") || parts.includes(".turbo")) return false
  if (parts.at(-2) === ".next" && ["cache", "dev"].includes(parts.at(-1)))
    return false
  const base = parts[parts.length - 1]
  if (base === ".env" || (base.startsWith(".env.") && base !== ".env.example"))
    return false
  if (base.endsWith(".tsbuildinfo")) return false
  return true
}

function rewritePackageJson(dir, workspaceTarget) {
  const file = join(dir, "package.json")
  const pkg = JSON.parse(readFileSync(file, "utf8"))
  for (const section of ["dependencies", "devDependencies"]) {
    for (const [name, version] of Object.entries(pkg[section] ?? {})) {
      if (version === "workspace:*") {
        const short = name.replace("@trueteams/", "")
        pkg[section][name] = workspaceTarget(short)
      }
    }
  }
  writeFileSync(file, JSON.stringify(pkg, null, 2) + "\n")
}

function fixTsconfig(dir) {
  const file = join(dir, "tsconfig.json")
  if (!existsSync(file)) return
  const text = readFileSync(file, "utf8").replaceAll(
    "../../tsconfig.base.json",
    "../tsconfig.base.json"
  )
  writeFileSync(file, text)
}

function copyLocalPackages(appOut) {
  for (const name of PACKAGES) {
    const dest = join(appOut, "local-packages", name)
    cpSync(join(root, "packages", name), dest, {
      recursive: true,
      filter: skip,
    })
    rewritePackageJson(dest, (short) => `file:../${short}`)
    fixTsconfig(dest)
  }
}

// API
const apiOut = join(out, "api")
cpSync(join(root, "apps", "api"), apiOut, { recursive: true, filter: skip })
rewritePackageJson(apiOut, (short) => `file:./local-packages/${short}`)
fixTsconfig(apiOut)
copyLocalPackages(apiOut)

// Web
const webOut = join(out, "web")
cpSync(join(root, "apps", "web"), webOut, { recursive: true, filter: skip })
rewritePackageJson(webOut, (short) => `file:./local-packages/${short}`)
fixTsconfig(webOut)
copyLocalPackages(webOut)

// Shared base tsconfig sits next to the two app folders on the server
// (/home/trueteams/tsconfig.base.json), matching the ../ fix above.
cpSync(join(root, "tsconfig.base.json"), join(out, "tsconfig.base.json"))

console.log("package-deploy: release ready at deploy-output/release")
