import { type Traffic, traffics } from "@/shared/api"

export type EventsSearch = { view?: "names"; traffic?: Traffic; action?: string }

export function parseEvents(search: Partial<Record<keyof EventsSearch, unknown>>): EventsSearch {
  const traffic = traffics.find((one) => one === search.traffic)
  return {
    ...(search.view === "names" && { view: search.view }),
    ...(traffic && { traffic }),
    ...(typeof search.action === "string" && search.action && { action: search.action }),
  }
}
