import {
  errorBodySchema,
  fileTypes,
  signOutSchema,
  type Schema,
} from "@trueteams/api-contracts"
import { translate } from "@/lib/i18n"
import { isPreview } from "../preview/mode"
import { ValidationError } from "../dashboard/data/errors"

/** Without this the app runs on browser-only demo data. */
export const apiUrl = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(
  /\/+$/,
  ""
)
export const connected = Boolean(apiUrl) && !isPreview

/**
 * http: the server refused, with a status. contract: it answered with
 * something this app does not understand. The rest never got an answer.
 */
export type FailureKind =
  "http" | "contract" | "network" | "timeout" | "cancelled"

/** A failed request; its message is safe to show. */
export class ApiRequestError extends ValidationError {
  /** The HTTP status, or 0 when there was no usable answer. */
  readonly status: number
  readonly kind: FailureKind
  /** The server's own name for the problem, and its id in the server log. */
  readonly code: string | undefined
  readonly requestId: string | undefined
  constructor(
    message: string,
    status: number,
    details: {
      kind?: FailureKind
      code?: string | undefined
      requestId?: string | undefined
    } = {}
  ) {
    super(message)
    this.status = status
    this.kind = details.kind ?? "http"
    this.code = details.code
    this.requestId = details.requestId
  }
  /** Whether a write may have been saved although this error came back. */
  get uncertain(): boolean {
    return this.status === 0 || this.status >= 500
  }
}

export type RequestOptions = {
  /** A body makes it a POST by default. */
  method?: string
  body?: unknown
  /** Cancels the request, on top of its own time limit. */
  signal?: AbortSignal
}

const messages: Record<Exclude<FailureKind, "http">, string> = {
  contract: "The server sent an unexpected answer. Try again shortly.",
  network: "Could not reach the server. Check your connection and try again.",
  timeout:
    "The server took too long to respond. Check your connection and try again.",
  cancelled: "The request was cancelled.",
}
const failure = (kind: Exclude<FailureKind, "http">) =>
  new ApiRequestError(messages[kind], 0, { kind })

const contentType = (response: Response) =>
  (response.headers.get("content-type") ?? "")
    .split(";")[0]!
    .trim()
    .toLowerCase()

async function refusal(response: Response): Promise<ApiRequestError> {
  const parsed =
    contentType(response) === "application/json"
      ? errorBodySchema.safeParse(await response.json().catch(() => null))
      : undefined
  const { message, code, requestId } = parsed?.data ?? {}
  return new ApiRequestError(
    response.status === 429
      ? "Too many attempts. Wait a moment and try again."
      : (message ?? "The request failed. Try again."),
    response.status,
    { code, requestId }
  )
}

/**
 * One request with the session cookie, never retried. `read` turns a
 * successful answer into the expected value, or throws.
 */
async function send<T>(
  path: string,
  accept: string,
  { method, body, signal }: RequestOptions,
  read: (response: Response) => Promise<T>
): Promise<T> {
  const verb = method ?? (body === undefined ? "GET" : "POST")
  // Writes may carry a file, so they get longer than reads.
  const limit = AbortSignal.timeout(
    verb === "GET" && accept === "application/json" ? 20_000 : 60_000
  )
  try {
    const response = await fetch(apiUrl + path, {
      method: verb,
      credentials: "include",
      // The API never redirects a request made here; a page might.
      redirect: "manual",
      signal: signal ? AbortSignal.any([signal, limit]) : limit,
      headers: {
        accept,
        ...(body !== undefined && { "content-type": "application/json" }),
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    })
    if (
      response.type === "opaqueredirect" ||
      (response.status >= 300 && response.status < 400)
    )
      throw failure("contract")
    if (!response.ok) throw await refusal(response)
    return await read(response)
  } catch (error) {
    if (error instanceof ApiRequestError) throw error
    if (signal?.aborted) throw failure("cancelled")
    if (limit.aborted) throw failure("timeout")
    throw failure("network")
  }
}

/** Asks for JSON and returns it only if it matches the schema. */
export function requestJson<T>(
  path: string,
  schema: Schema<T>,
  options: RequestOptions = {}
): Promise<T> {
  return send(path, "application/json", options, async (response) => {
    if (contentType(response) !== "application/json") throw failure("contract")
    const text = await response.text()
    let data: unknown
    try {
      data = JSON.parse(text)
    } catch {
      throw failure("contract")
    }
    const parsed = schema.safeParse(data)
    if (parsed.success) return parsed.data
    // Which fields were wrong, for whoever investigates; never their values.
    console.error(
      "Unexpected answer from " + path.split("?")[0],
      parsed.error.issues.slice(0, 5).map((issue) => issue.path.join("."))
    )
    throw failure("contract")
  })
}

/** For routes that answer 204 No Content. */
export function requestVoid(
  path: string,
  options: RequestOptions = {}
): Promise<void> {
  return send(path, "application/json", options, async (response) => {
    if (response.status !== 204) throw failure("contract")
  })
}

/** A file the API serves to the signed-in user. */
export function requestFile(
  path: string,
  options: Pick<RequestOptions, "signal"> = {}
): Promise<Blob> {
  return send(path, "*/*", options, async (response) => {
    if (!(fileTypes as readonly string[]).includes(contentType(response)))
      throw failure("contract")
    return response.blob()
  })
}

/**
 * Says so when a write may have gone through although its answer was lost, so
 * nobody repeats it blindly.
 */
export async function confirmWrite<T>(write: Promise<T>): Promise<T> {
  try {
    return await write
  } catch (error) {
    // Offline, the request never left this device.
    const unsent =
      error instanceof ApiRequestError &&
      error.kind === "network" &&
      navigator.onLine === false
    if (error instanceof ApiRequestError && error.uncertain && !unsent)
      throw new ApiRequestError(
        "Could not confirm that this was saved. Check the latest data before trying again.",
        error.status,
        error
      )
    throw error
  }
}

/** Where to go after signing in: only a path on this site. */
export function nextPath(): string {
  const next = new URLSearchParams(location.search).get("next") ?? ""
  return /^\/(?![/\\])/.test(next) ? next : "/"
}

export async function signOut() {
  try {
    await requestJson("/api/auth/sign-out", signOutSchema, { body: {} })
  } catch (error) {
    window.alert(
      translate("You are still signed in.") +
        " " +
        translate(error instanceof Error ? error.message : "Try again.")
    )
    return
  }
  location.replace("/sign-in")
}
