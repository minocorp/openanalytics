import { type Status, statuses } from "@/shared/api"

export type ErrorsSearch = { status?: Status }

export function parseErrors(search: { status?: unknown }): ErrorsSearch {
  const status = statuses.find((one) => one === search.status)
  return status ? { status } : {}
}
