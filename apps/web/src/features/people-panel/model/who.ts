import { useNavigate, useSearch } from "@tanstack/react-router"

import type { Filters, Selection } from "@/shared/api"

export type Who = Partial<Pick<Selection, "did" | "stopped" | "within">> & { filters?: Filters }
export type WhoSearch = { who?: Who }

export function parseWho({ who }: { who?: unknown }): WhoSearch {
  if (!who || typeof who !== "object") return {}
  const { did, stopped, within, filters } = who as Record<string, unknown>
  return {
    who: {
      ...(Array.isArray(did) && { did: did.filter((action) => typeof action === "string") }),
      ...(stopped === true && { stopped }),
      ...(typeof within === "number" && { within }),
      ...(typeof filters === "object" && filters !== null && { filters }),
    },
  }
}

export function usePeoplePanel() {
  const { who } = parseWho(useSearch({ strict: false }))
  const navigate = useNavigate()
  const go = (next: Who | undefined) =>
    navigate({ to: ".", search: (previous) => ({ ...previous, who: next }) })
  return { who, open: go, close: () => go(undefined) }
}
