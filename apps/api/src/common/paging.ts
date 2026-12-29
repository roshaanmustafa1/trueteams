import type { Page } from "@trueteams/api-contracts"

export type PageQuery = { page: number; pageSize: number }

/** One page of a list already in memory. */
export function pageOf<T>(all: T[], { page, pageSize }: PageQuery): Page<T> {
  const from = (page - 1) * pageSize
  return {
    items: all.slice(from, from + pageSize),
    page,
    pageSize,
    total: all.length,
  }
}
