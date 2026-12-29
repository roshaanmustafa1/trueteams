// Fetches every built web asset through the public address and compares it
// byte for byte with the build. A CDN that kept an empty or cut-off copy of a
// script leaves every page dead, and health checks do not notice.
//   node scripts/verify-assets.mjs https://trueteams.net
// NEXT_DEPLOYMENT_ID must match the build, so the same URLs are requested.
import { readdirSync, readFileSync } from "node:fs"
import { join, relative, sep } from "node:path"

const base = process.argv[2]?.replace(/\/+$/, "")
if (!base) {
  console.error("usage: node scripts/verify-assets.mjs <site url>")
  process.exit(2)
}
const root = process.argv[3] ?? "apps/web/.next/static"
const id = process.env.NEXT_DEPLOYMENT_ID
const query = id ? "?dpl=" + id : ""

const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && /\.(js|css|woff2)$/.test(entry.name))
  .map((entry) => join(entry.parentPath, entry.name))
if (!files.length) {
  console.error("no built assets in " + root)
  process.exit(2)
}

let failed = 0
for (const file of files) {
  const path = relative(root, file).split(sep).map(encodeURIComponent).join("/")
  const url = base + "/_next/static/" + path + query
  let problem
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(30_000) })
    const body = Buffer.from(await response.arrayBuffer())
    const built = readFileSync(file)
    if (response.status !== 200) problem = "status " + response.status
    else if (!body.equals(built))
      problem = `${body.length} bytes served, ${built.length} built`
  } catch (error) {
    problem = error.message
  }
  if (problem) {
    failed++
    console.error(`${url}: ${problem}`)
  }
}
if (failed) {
  console.error(
    `${failed} of ${files.length} assets are wrong. Purge them from the CDN.`
  )
  process.exit(1)
}
console.log(`all ${files.length} assets match the build`)
