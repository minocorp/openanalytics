import { useNavigate, useSearch } from "@tanstack/react-router"

import type { Selection } from "@/shared/api"

export type PeopleSearch = Partial<Omit<Selection, "period" | "filters">>

const isDays = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) > 0 && (value as number) <= 365

export function parsePeople(search: Partial<Record<keyof PeopleSearch, unknown>>): PeopleSearch {
  const did = Array.isArray(search.did)
    ? search.did.filter((action): action is string => typeof action === "string")
    : []
  const properties = Object.entries(Object(search.properties) as Record<string, unknown>).filter(
    ([, value]) => typeof value === "string",
  )
  return {
    ...(did.length && { did: did.slice(0, 8) }),
    ...(search.stopped === true && { stopped: true }),
    ...(isDays(search.within) && { within: Math.min(search.within, 90) }),
    ...(isDays(search.away) && { away: search.away }),
    ...(properties.length && {
      properties: Object.fromEntries(properties) as Record<string, string>,
    }),
  }
}

export function useSelection() {
  const chosen = parsePeople(useSearch({ strict: false }))
  const navigate = useNavigate()
  return {
    chosen,
    change: (next: PeopleSearch) =>
      navigate({ to: ".", search: (previous) => ({ ...previous, ...next }) }),
  }
}
