import type { ApiError } from "@trueteams/api-contracts"

/**
 * The API is a separate server. With API_PROXY_URL set, its rewrite answers
 * first; without it a caller gets this, not the site's "not found" page.
 */
function notFound() {
  const body: ApiError = {
    code: "not_found",
    message: "The API is not served from this address.",
  }
  return Response.json(body, {
    status: 404,
    headers: { "cache-control": "no-store" },
  })
}

export {
  notFound as GET,
  notFound as POST,
  notFound as PUT,
  notFound as PATCH,
  notFound as DELETE,
}
