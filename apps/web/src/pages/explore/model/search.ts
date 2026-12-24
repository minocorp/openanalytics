import { useNavigate, useSearch } from "@tanstack/react-router"

import { measures, type Split, splits, units } from "@/shared/api"

export const kinds = ["trend", "funnel", "retention", "paths", "speed"] as const
export type Kind = (typeof kinds)[number]
export const isKind = (kind: string): kind is Kind => kinds.some((one) => one === kind)

export type ExploreSearch = {
  actions?: string[]
  measure?: (typeof measures)[number]
  unit?: (typeof units)[number]
  property?: string
  by?: Split
  steps?: string[]
  within?: number
  first?: string
  back?: string
  action?: string
}

const oneOf = <Value extends string>(values: readonly Value[], given: unknown) =>
  values.find((value) => value === given)
const text = (given: unknown) => (typeof given === "string" && given ? given : undefined)
const texts = (given: unknown, most: number) => {
  const all = Array.isArray(given) ? given.filter((one) => text(one) !== undefined) : []
  return all.length ? (all.slice(0, most) as string[]) : undefined
}

export function parseExplore(search: Partial<Record<keyof ExploreSearch, unknown>>): ExploreSearch {
  const within = Number(search.within)
  const parsed: ExploreSearch = {
    actions: texts(search.actions, 5),
    measure: oneOf(measures, search.measure),
    unit: oneOf(units, search.unit),
    property: text(search.property),
    by: oneOf(splits, search.by),
    steps: texts(search.steps, 8),
    within: Number.isInteger(within) && within > 0 && within <= 90 ? within : undefined,
    first: text(search.first),
    back: text(search.back),
    action: text(search.action),
  }
  return Object.fromEntries(Object.entries(parsed).filter(([, value]) => value !== undefined))
}

export function useQuestion() {
  const question = parseExplore(useSearch({ strict: false }))
  const navigate = useNavigate()
  return {
    question,
    ask: (next: ExploreSearch) =>
      navigate({ to: ".", search: (previous) => ({ ...previous, ...next }) }),
  }
}
