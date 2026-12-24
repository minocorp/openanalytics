import { useQuery } from "@tanstack/react-query"

import { api } from "@/shared/api"

import { ANY_PAGE } from "./action-text"

const pageEvents = ["page_view", "page_leave", "web_speed"]
const staleTime = 300_000

export function useActions(project: string) {
  const events = useQuery(api.describe.queryOptions({ input: { project }, staleTime })).data?.events
  const pages = useQuery(
    api.breakdown.queryOptions({
      input: { project, period: "84d", by: "page", limit: 1000 },
      staleTime,
    }),
  ).data?.rows
  const named = events?.filter(({ name }) => !pageEvents.includes(name)) ?? []
  return {
    isReady: !!events && !!pages,
    events: named,
    actions: [
      ANY_PAGE,
      ...named.map(({ name }) => name),
      ...(pages?.map(({ value }) => value) ?? []),
    ],
  }
}
