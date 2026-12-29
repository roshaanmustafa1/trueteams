import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaNeon } from "@prisma/adapter-neon"
import { neonConfig } from "@neondatabase/serverless"
import ws from "ws"
import { ConflictException } from "@nestjs/common"
import { PrismaClient, type Prisma } from "../generated/prisma/client.js"

export type Database = PrismaClient
export type Transaction = Prisma.TransactionClient

// WHM blocks outbound 5432, so Neon goes over HTTPS/WebSocket (443).
// Local Docker Postgres keeps the plain pg adapter.
function neonAdapter(url: string, max: number) {
  neonConfig.webSocketConstructor = ws
  return new PrismaNeon({ connectionString: url, max })
}

export async function connectDatabase(
  url: string,
  max = 10
): Promise<Database> {
  const database = new PrismaClient({
    adapter: url.includes("neon.tech")
      ? neonAdapter(url, max)
      : new PrismaPg({ connectionString: url, max }),
  })
  // A privileged role would silently bypass tenant isolation.
  const [role] = await database.$queryRaw<{ unsafe: boolean }[]>`
    SELECT rolsuper OR rolbypassrls AS unsafe
    FROM pg_roles WHERE rolname = current_user`
  if (role?.unsafe !== false) {
    await database.$disconnect()
    throw new Error("DATABASE_URL must use a role without BYPASSRLS")
  }
  return database
}

/** Prisma's codes for a database that is down, unreachable or full. */
const outages = new Set([
  "P1000",
  "P1001",
  "P1002",
  "P1008",
  "P1010",
  "P1011",
  "P1017",
  "P2024",
  "P2028",
  "P2037",
  "ECONNREFUSED",
  "ECONNRESET",
  "ENOTFOUND",
  "ETIMEDOUT",
])
export function isUnavailable(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  const { code } = error as { code?: unknown }
  return (
    error.name === "PrismaClientInitializationError" ||
    (typeof code === "string" && outages.has(code)) ||
    isUnavailable(error.cause)
  )
}

const conflicts = new Set(["P2002", "P2003", "P2034"])

/**
 * Runs queries with the workspace bound for row-level security. The setting is
 * local to the transaction, so it cannot leak through the connection pool.
 */
export async function inWorkspace<T>(
  database: Database,
  workspaceId: string,
  run: (tx: Transaction) => Promise<T>
): Promise<T> {
  try {
    return await database.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.tenant_id', ${workspaceId}, true)`
      return run(tx)
    })
  } catch (error) {
    const code = (error as { code?: unknown }).code
    if (typeof code === "string" && conflicts.has(code))
      throw new ConflictException(
        "This conflicts with another change. Reload and try again."
      )
    throw error
  }
}

export const toDay = (date: Date) => date.toISOString().slice(0, 10)
export const fromDay = (day: string) => new Date(day + "T00:00:00Z")
