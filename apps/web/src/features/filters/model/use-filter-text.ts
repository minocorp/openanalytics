import { useQuery } from "@tanstack/react-query"

import { api } from "@/shared/api"
import { usePropertyText, useText } from "@/shared/i18n"

import { en } from "../text/en"
import { ko } from "../text/ko"
import type { FilterName } from "./search"

export function useFilterText(project: string) {
  const { group } = useText({ en, ko })
  const property = usePropertyText()
  const groups = useQuery(api.groups.queryOptions({ input: { project } })).data?.groups ?? []
  return {
    groups,
    names: { ...property.names, ...(groups.length && { group }) } as Record<FilterName, string>,
    name: (filter: FilterName) => (filter === "group" ? group : property.names[filter]),
    value: (filter: FilterName, stored: string) =>
      filter === "group"
        ? (groups.find(({ id }) => id === stored)?.name ?? stored)
        : property.value(filter, stored),
  }
}
