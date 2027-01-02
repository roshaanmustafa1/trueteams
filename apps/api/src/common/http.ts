import { randomUUID } from "node:crypto"
import {
  STATUS_CODES,
  type IncomingMessage,
  type ServerResponse,
} from "node:http"
import {
  Catch,
  HttpException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
  type ArgumentMetadata,
  type ArgumentsHost,
  type ExceptionFilter,
  type PipeTransform,
} from "@nestjs/common"
import { BadRequestException } from "@nestjs/common"
import { errorCodes, idSchema, type ApiError } from "@trueteams/api-contracts"
import { isUnavailable } from "../database/client.js"
import type { ZodType } from "zod"
import { log } from "./log.js"

/** Set by us from the socket, so a client cannot choose its rate-limit bucket. */
export const CLIENT_IP_HEADER = "x-trueteams-client-ip"

export type ApiRequest = IncomingMessage & {
  requestId?: string
  ip?: string
  params: Record<string, string>
}

export class ZodPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}
  transform(
    value: unknown,
    { data }: ArgumentMetadata = { type: "custom" }
  ): T {
    const result = this.schema.safeParse(value)
    if (result.success) return result.data
    const issue = result.error.issues[0]
    throw new BadRequestException(
      issue
        ? (issue.path.join(".") || data || "request") + ": " + issue.message
        : "Invalid request."
    )
  }
}

/** For ids in the path; a malformed one never reaches the database. */
export const validId = new ZodPipe(idSchema)

/** Answers in the one error shape every client understands. */
function sendError(
  request: ApiRequest,
  response: ServerResponse,
  status: number,
  message: string
): void {
  const body: ApiError = {
    code:
      (errorCodes as Record<number, string>)[status] ??
      (status < 500 ? errorCodes[400] : errorCodes[500]),
    message: message || STATUS_CODES[status] || "The request failed.",
    ...(request.requestId ? { requestId: request.requestId } : {}),
  }
  response.statusCode = status
  response.setHeader("content-type", "application/json; charset=utf-8")
  response.end(JSON.stringify(body))
}

/** Enough to find a fault without logging a message that may hold data. */
function faultOf(error: unknown) {
  if (!(error instanceof Error)) return { reason: "unknown" }
  const { code } = error as { code?: unknown }
  const contract = error.message.startsWith("Serialization failed")
  return {
    reason: error.name,
    ...(typeof code === "string" && { code }),
    // How the answer broke its contract; Zod never quotes the value.
    ...(contract && { contract: error.message.slice(0, 300) }),
    at: (error.stack ?? "")
      .split("\n")
      .filter((line) => /^\s+at /.test(line))
      .slice(0, 3)
      .map((line) => line.trim())
      .join(" | "),
  }
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp()
    const request = http.getRequest<ApiRequest>()
    const response = http.getResponse<ServerResponse>()
    const status =
      error instanceof HttpException
        ? error.getStatus()
        : isUnavailable(error)
          ? 503
          : 500
    if (status >= 500)
      log("error", "unhandled error", {
        requestId: request.requestId ?? "",
        ...faultOf(error),
      })
    // Part of a file may be out already; ending it early shows it is cut.
    if (response.headersSent) return void response.destroy()
    sendError(
      request,
      response,
      status,
      status === 503
        ? "The service is unavailable right now. Try again shortly."
        : status < 500 && error instanceof HttpException
          ? error.message
          : "Something went wrong."
    )
  }
}

/** The body parser's own errors, in words that do not quote the body. */
export function explainBodyError(
  error: { type?: string },
  _request: ApiRequest,
  _response: ServerResponse,
  next: (error: unknown) => void
): void {
  if (error.type === "entity.parse.failed")
    return next(new BadRequestException("The request body is not valid JSON."))
  if (error.type === "entity.too.large")
    return next(new PayloadTooLargeException(TOO_LARGE))
  if (error.type?.endsWith(".unsupported"))
    return next(
      new UnsupportedMediaTypeException("Send the request body as UTF-8 JSON.")
    )
  next(error)
}

const TOO_LARGE = "This request is too large."

/** Email links carry a one-time token in the path; keep it out of logs. */
export function safePath(url: string): string {
  return (url.split("?")[0] ?? "").replace(
    /^(\/api\/auth\/reset-password\/)[^/]+/i,
    "$1[redacted]"
  )
}

const AUTH_BODY_LIMIT = 32 * 1024

/** Better Auth reads its own body, so bound it before handing it over. */
export function limitAuthBody(
  request: ApiRequest,
  response: ServerResponse,
  next: () => void
): void {
  const length = Number(request.headers["content-length"] ?? 0)
  const status = request.headers["transfer-encoding"]
    ? 411
    : length > AUTH_BODY_LIMIT
      ? 413
      : 0
  if (!status) return next()
  sendError(
    request,
    response,
    status,
    status === 411 ? "Send the length of the request body." : TOO_LARGE
  )
}

const SLOW_REQUEST = 10_000

/** Request id, security headers and one log line per request. */
export function requestContext(
  request: ApiRequest,
  response: ServerResponse,
  next: () => void
): void {
  const started = Date.now()
  request.requestId = randomUUID()
  request.headers[CLIENT_IP_HEADER] = request.ip ?? ""
  response.setHeader("x-request-id", request.requestId)
  response.setHeader("x-content-type-options", "nosniff")
  response.setHeader("cache-control", "no-store")
  response.setHeader("referrer-policy", "no-referrer")
  response.setHeader(
    "content-security-policy",
    "default-src 'none'; frame-ancestors 'none'"
  )
  const entry = () => ({
    requestId: request.requestId ?? "",
    method: request.method ?? "",
    path: safePath(request.url ?? ""),
    ms: Date.now() - started,
  })
  // A request that never answers would otherwise leave no line at all.
  const slow = setTimeout(
    () => log("warn", "request still running", entry()),
    SLOW_REQUEST
  )
  slow.unref()
  response.on("close", () => {
    clearTimeout(slow)
    if (!response.writableFinished) log("warn", "request aborted", entry())
  })
  response.on("finish", () =>
    log("info", "request", {
      requestId: request.requestId ?? "",
      method: request.method ?? "",
      // The query can carry tokens, so only the path is logged.
      path: safePath(request.url ?? ""),
      status: response.statusCode,
      ms: Date.now() - started,
    })
  )
  next()
}

const BODY_LIMIT = 256 * 1024

/** Every body stays small except the three that may carry a file. */
export function limitBody(
  request: ApiRequest & { method?: string; url?: string },
  response: ServerResponse,
  next: () => void
): void {
  const message =
    request.method === "POST" &&
    /^\/api\/v1\/workspaces\/[^/]+\/(messages|backgrounds|tasks\/[^/]+\/attachments)\/?(\?|$)/.test(
      request.url ?? ""
    )
  const length = Number(request.headers["content-length"] ?? 0)
  if (message || length <= BODY_LIMIT) return next()
  sendError(request, response, 413, TOO_LARGE)
}
