import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { test } from "node:test"
import { pathToFileURL } from "node:url"
import { shapes } from "@/components/icons/shapes"

const drawnBy = async (name: string) => {
  const file = pathToFileURL(path.join(icons, name + ".mjs")).href
  return ((await import(file)) as { __iconData: { node: Node } }).__iconData
    .node
}
type Node = [string, Record<string, string>][]

// Not among the package's exports, so found through a file that is.
const icons = path.join(
  path.dirname(createRequire(import.meta.url).resolve("lucide-react")),
  "../esm/icons"
)

test("the shapes of state icons are those of the installed Lucide", async () => {
  for (const [name, shape] of Object.entries(shapes)) {
    // The key is only for React.
    const drawn = (await drawnBy(name)).map(([tag, attributes]) => [
      tag,
      Object.fromEntries(
        Object.entries(attributes).filter(([name]) => name !== "key")
      ),
    ])
    assert.deepEqual(shape, drawn, name)
  }
})

// Otherwise an icon would change a little as its moving version takes over.
test("moving icons have the shapes of the installed Lucide", async () => {
  const folder = path.join(import.meta.dirname, "../components/icons/animated")
  const list = readFileSync(path.join(folder, "../hover-icons.tsx"), "utf8")
  const used = [...list.matchAll(/"\.\/animated\/([\w-]+)"\)/g)].map(
    (m) => m[1]!
  )
  const files = readdirSync(folder)
    .filter((file) => file.endsWith(".tsx"))
    .map((file) => file.replace(".tsx", ""))
    .filter((name) => name !== "create-animated-icon")
  assert.deepEqual(files.sort(), used.sort())
  const attributes =
    /\s(d|x|y|width|height|rx|ry|cx|cy|r|x1|x2|y1|y2|points)="([^"]*)"/g
  for (const name of files) {
    const source = readFileSync(path.join(folder, name + ".tsx"), "utf8")
    const copied = [
      ...source.matchAll(
        /<(?:m\.)?(path|rect|circle|line|polyline|polygon|ellipse)\b([\s\S]*?)\/>/g
      ),
    ].map(([, tag, rest]) => [
      tag,
      ...[...rest!.matchAll(attributes)].map((m) => m[1] + "=" + m[2]).sort(),
    ])
    const drawn = (await drawnBy(name)).map(([tag, shape]) => [
      tag,
      ...Object.entries(shape)
        .filter(([key]) => key !== "key")
        .map(([key, value]) => key + "=" + value)
        .sort(),
    ])
    const sorted = (shapes: unknown[]) => shapes.map(String).sort()
    assert.deepEqual(sorted(copied), sorted(drawn), name)
  }
})
