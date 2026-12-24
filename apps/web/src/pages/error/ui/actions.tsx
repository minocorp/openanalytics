import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ChevronDownIcon } from "lucide-react"

import { useFilters } from "@/features/filters"
import { api, type Status, useMe } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { Button } from "@openanalytics/ui/components/button"
import { Menu, MenuItem } from "@openanalytics/ui/components/menu"

import { en } from "../text/en"
import { ko } from "../text/ko"

const RECENT = 3

export function Actions({
  project,
  error,
  status,
}: {
  project: string
  error: number
  status: Status
}) {
  const t = useText({ en, ko })
  const { period } = useFilters()
  const { canWrite } = useMe()
  const queryClient = useQueryClient()
  const releases = useQuery({
    ...api.overview.queryOptions({ input: { project, period } }),
    enabled: canWrite && status === "open",
  }).data?.releases
  const { mutate, isPending, isError } = useMutation(
    api.updateError.mutationOptions({
      onSuccess: () =>
        Promise.all(
          [api.error, api.errors].map((read) =>
            queryClient.invalidateQueries({ queryKey: read.key() }),
          ),
        ),
    }),
  )
  if (!canWrite) return null
  const change = (next: Status, version?: string) =>
    mutate({ project, error, status: next, version })
  return (
    <>
      {isError && (
        <p role="alert" className="text-bad">
          {t.failed}
        </p>
      )}
      {status !== "open" ? (
        <Button loading={isPending} onClick={() => change("open")}>
          {t.reopen}
        </Button>
      ) : (
        <>
          <Button loading={isPending} onClick={() => change("ignored")}>
            {t.ignore}
          </Button>
          {releases?.length ? (
            <Menu
              trigger={
                <Button variant="primary" loading={isPending}>
                  {t.resolve}
                  <ChevronDownIcon />
                </Button>
              }
            >
              <MenuItem onClick={() => change("resolved")}>{t.nextVersion}</MenuItem>
              {releases
                .slice(-RECENT)
                .toReversed()
                .map(({ version }) => (
                  <MenuItem key={version} onClick={() => change("resolved", version)}>
                    {t.inVersion(version)}
                  </MenuItem>
                ))}
            </Menu>
          ) : (
            <Button variant="primary" loading={isPending} onClick={() => change("resolved")}>
              {t.resolve}
            </Button>
          )}
        </>
      )}
    </>
  )
}
