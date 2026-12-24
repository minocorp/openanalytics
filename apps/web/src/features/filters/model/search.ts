import { useNavigate, useSearch } from "@tanstack/react-router"

import { type Filters, periods, type Period, properties } from "@/shared/api"

export const names = [...properties, "group"] as const
export type FilterName = (typeof names)[number]

export type FilterSearch = { period: Period; filters: Filters }

export function parseFilters(search: { period?: unknown; filters?: unknown }): FilterSearch {
  const given = Object(search.filters) as Record<string, unknown>
  return {
    period: periods.find((period) => period === search.period) ?? "28d",
    filters: Object.fromEntries(
      names.filter((name) => typeof given[name] === "string").map((name) => [name, given[name]]),
    ),
  }
}

export function useFilters() {
  const { period, filters } = parseFilters(useSearch({ strict: false }))
  const navigate = useNavigate()
  const go = (change: Partial<FilterSearch>) =>
    navigate({ to: ".", search: (previous) => ({ ...previous, ...change }) })
  return {
    period,
    filters,
    setPeriod: (next: Period) => go({ period: next }),
    add: (property: FilterName, value: string) =>
      go({ filters: { ...filters, [property]: value } }),
    remove: (property: FilterName) => {
      const { [property]: _, ...rest } = filters
      return go({ filters: rest })
    },
  }
}
