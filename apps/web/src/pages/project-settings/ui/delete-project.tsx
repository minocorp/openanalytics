import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"

import { api, type Project } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { Confirm } from "@/shared/ui"

import { en } from "../text/en"
import { ko } from "../text/ko"

export function DeleteProject({ project: { id, name } }: { project: Project }) {
  const t = useText({ en, ko })
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { mutateAsync } = useMutation(
    api.deleteProject.mutationOptions({
      onSuccess: async () => {
        await navigate({ to: "/" })
        await queryClient.invalidateQueries({ queryKey: api.projects.key() })
      },
    }),
  )
  return (
    <Confirm
      size="md"
      action={t.delete}
      title={t.deleteTitle(name)}
      body={t.deleteBody}
      typed={{ label: t.deleteType(name), text: name }}
      onConfirm={() => mutateAsync({ project: id })}
    />
  )
}
