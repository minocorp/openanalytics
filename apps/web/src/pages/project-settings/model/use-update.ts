import { useMutation, useQueryClient } from "@tanstack/react-query"

import { api } from "@/shared/api"

export function useUpdate() {
  const queryClient = useQueryClient()
  return useMutation(
    api.updateProject.mutationOptions({ onSuccess: () => queryClient.invalidateQueries() }),
  )
}
