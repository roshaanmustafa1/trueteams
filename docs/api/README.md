# TrueTeams API

One HTTP API serves the web app and any later client, such as a mobile app. [endpoints.md](endpoints.md) lists every route. The contract itself is code: the Zod schemas in `packages/api-contracts`. The server checks each request and each answer against them, the web app checks each answer again, and TypeScript types are inferred from them.

## Addresses

| Part                | Served by              | Contract                                                                                  |
| ------------------- | ---------------------- | ----------------------------------------------------------------------------------------- |
| `/api/v1/…`         | NestJS, our own routes | `packages/api-contracts`, always enforced                                                 |
| `/health`           | NestJS                 | `healthResponseSchema`. For monitoring, not versioned                                     |
| `/api/auth/…`       | Better Auth            | Better Auth's own. The parts the web app uses are in `packages/api-contracts/src/auth.ts` |
| Every other address | Next.js, the web app   | Pages, not data                                                                           |

The browser calls the API directly at `NEXT_PUBLIC_API_BASE_URL`. If `API_PROXY_URL` is set, the web server also passes `/api/…` on to it. Without it, the web server answers `/api/…` with a JSON 404, never with a page.

## Requests

- Send bodies as UTF-8 JSON with `content-type: application/json`. A body may be 256 KB, or 3 MB on the two routes that take a file (`POST …/messages` and `POST …/attachments`), and 32 KB under `/api/auth`.
- Unknown fields and unknown query parameters are refused, so a typing mistake is never silently ignored.
- Ids are UUIDs. Days are `YYYY-MM-DD`, times are ISO 8601 in UTC, and both start at year 1.
- Text may not contain the NUL character.
- Files are sent as base64 in JSON, up to 2 MB. The server decides the type from the content, not from the name.

## Sessions and permissions

Better Auth sets an HTTP-only session cookie. Every `/api/v1/workspaces/:workspaceId` route needs it, and needs membership of that workspace:

| Access   | Who                            |
| -------- | ------------------------------ |
| `public` | Anyone                         |
| `read`   | Every member, viewers included |
| `write`  | Owner, admin, member           |
| `manage` | Owner, admin                   |

A few actions ask for more, such as changing another person's time entry. A change also needs an allowed `Origin` header. A client that is not a browser would need a token-based session, which is not built yet.

A workspace you do not belong to answers 404, with the same words as one that does not exist.

## Answers

- JSON routes answer `application/json` with the bare object, list or page. There is no wrapper.
- `204` has no body.
- Two routes answer with a file, as `content-disposition: attachment`.
- Fields that are not in the schema are removed before sending. An answer that does not fit its schema is not sent; the caller gets a 500 and the server log says what was wrong with it.
- Every answer carries `x-request-id`.

### Pages

Lists marked "page" take `page` (from 1) and `pageSize` (1 to 100, 50 by default) and answer `{ items, page, pageSize, total }`. A page after the last one is empty. The order is fixed; there is no sort parameter.

### Errors

Every error under `/api/v1` has this shape (`apiErrorSchema`):

```json
{
  "code": "invalid_request",
  "message": "due: Not a valid day.",
  "requestId": "4f3c…"
}
```

`message` is safe to show. Use `code` or the status in programs, and give `requestId` when reporting a problem.

| Status | Code                     | When                                                                  |
| ------ | ------------------------ | --------------------------------------------------------------------- |
| 400    | `invalid_request`        | A malformed id, field, query or JSON body, or a rule the input breaks |
| 401    | `unauthenticated`        | No valid session                                                      |
| 403    | `forbidden`              | Signed in, but the role or the origin does not allow it               |
| 404    | `not_found`              | No such route or item, or it belongs to a workspace you are not in    |
| 409    | `conflict`               | Someone changed it first, or its state does not allow this            |
| 411    | `length_required`        | An `/api/auth` body without a length                                  |
| 413    | `too_large`              | The body is over its limit                                            |
| 415    | `unsupported_media_type` | A body encoding the server cannot read                                |
| 429    | `rate_limited`           | Too many requests; `retry-after` says how many seconds to wait        |
| 500    | `internal_error`         | A fault on our side. It never contains details                        |
| 503    | `unavailable`            | The database cannot be reached                                        |

422 is reserved and not used: input that is well formed but breaks a rule has always been a 400 here, and clients rely on that.

Better Auth errors are `{ "message": …, "code"?: … }` with a fitting status. An unknown `/api/auth` address is a 404 with an empty body.

## Changing items safely

- Tasks, documents and issues have a `version`. Send the one you read; if someone saved in between you get a 409 and nothing is changed.
- There is no idempotency key yet. If a `POST` ends without an answer, read the data again before repeating it. The web app never repeats a write by itself.

## Versions

- The version is in the path. `/api/v1` is the only one, and nothing in it is deprecated.
- Allowed within `v1`: a new route, a new optional input, a new field in an answer, a new error code. A client must ignore fields it does not know.
- Needs `v2`: removing or renaming a route or field, changing a type or its meaning, making an optional input required, a new value in a closed list, a stricter limit that valid clients would hit.
- To retire something, first mark it as deprecated here with a date, and keep it working until no supported client uses it. Installed mobile apps update slowly, so allow months.
- Deploy the API before a web app that needs a new field.

## Adding or changing a route

1. Write or change the schema in `packages/api-contracts`.
2. In the controller, use `ZodPipe` for the body or query, `validId` for each id in the path, `@Allow` for access and `@SerializeOptions({ schema })` for the answer.
3. Call it from the web app through `requestJson`, `requestVoid` or `requestFile` in `features/api/client.ts`.
4. Add it to [endpoints.md](endpoints.md) and to `apps/api/test/contracts.test.mjs`. That test fails if a route has no schema, no success case or no line in the table.

## OpenAPI

There is no generated OpenAPI file yet. `@nestjs/swagger` 12 can build one from these same Zod schemas and decorators, which is the recommended way once the dependency is approved. Until then the table is kept correct by the test above.
