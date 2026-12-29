// Lets Node run the app's TypeScript: the "@/" alias and imports without an
// extension, which the bundler otherwise resolves.
import { existsSync } from "node:fs"
import { registerHooks } from "node:module"
import { fileURLToPath } from "node:url"

const root = new URL("../", import.meta.url)

registerHooks({
  resolve(specifier, context, next) {
    const aliased = specifier.startsWith("@/")
    if (aliased || specifier.startsWith(".")) {
      const base = aliased
        ? new URL(specifier.slice(2), root)
        : new URL(specifier, context.parentURL)
      for (const end of [".ts", "/index.ts"])
        if (existsSync(fileURLToPath(base.href + end)))
          return next(base.href + end, context)
    }
    return next(specifier, context)
  },
})
