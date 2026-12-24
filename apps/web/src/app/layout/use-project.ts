import { useQuery } from "@tanstack/react-query"

import { api } from "@/shared/api"

export function useProject(id: string) {
  const { data, ...query } = useQuery(api.projects.queryOptions({ staleTime: Infinity }))
  return {
    ...query,
    projects: data?.projects,
    project: data?.projects.find((one) => one.id === id),
  }
}
