import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { api, type Scope } from "@/shared/api"

import type { Who } from "./who"

export const usePeople = (scope: Scope, { filters, ...who }: Who = {}) =>
  useQuery({
    ...api.people.queryOptions({
      input: { ...scope, ...who, filters: { ...scope.filters, ...filters } },
    }),
    placeholderData: keepPreviousData,
    refetchInterval: ({ state }) => (state.data?.total === 0 ? 5_000 : false),
  })
