import { useQuery } from "@tanstack/react-query"

import { api } from "./client"

export function useMe() {
  const { data } = useQuery(api.me.queryOptions({ staleTime: Infinity }))
  return data ?? { id: "", canWrite: false, isAdmin: false }
}
