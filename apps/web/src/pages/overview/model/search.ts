import { type MetricId, metrics } from "@/shared/api"

export type OverviewSearch = { metric?: MetricId }

export function parseOverview(search: { metric?: unknown }): OverviewSearch {
  const metric = metrics.find((id) => id === search.metric)
  return metric ? { metric } : {}
}
