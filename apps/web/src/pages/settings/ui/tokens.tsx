import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { api, type Token } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { Confirm, Failed } from "@/shared/ui"
import { Empty } from "@openanalytics/ui/components/empty"
import { Skeleton } from "@openanalytics/ui/components/skeleton"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

import { en } from "../text/en"
import { ko } from "../text/ko"
import { CreateToken } from "./create-token"
import { Section } from "./section"

export function Tokens() {
  const t = useText({ en, ko })
  const { data, isError, refetch } = useQuery(api.tokens.queryOptions())
  return (
    <Section title={t.tokens} about={t.tokensBody} action={<CreateToken />}>
      {!data && isError ? (
        <Failed onRetry={refetch} />
      ) : !data ? (
        <Skeleton className="m-4 h-10" />
      ) : data.length ? (
        <ul className="divide-y">
          {data.map((token) => (
            <TokenRow key={token.id} token={token} />
          ))}
        </ul>
      ) : (
        <Empty title={t.noTokens} />
      )}
    </Section>
  )
}

function TokenRow({ token }: { token: Token }) {
  const t = useText({ en, ko })
  const { locale } = useLocale()
  const queryClient = useQueryClient()
  const projects = useQuery(api.projects.queryOptions()).data?.projects
  const { mutateAsync } = useMutation(
    api.revokeToken.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries({ queryKey: api.tokens.key() }),
    }),
  )
  const { name, start, permission, project, lastUsedAt } = token
  const used = lastUsedAt
    ? new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(lastUsedAt))
    : t.never
  const place = projects?.find(({ id }) => id === project)?.name ?? project ?? t.everyProject
  return (
    <li className="flex items-center gap-4 px-4 py-2.5">
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium">{name}</div>
        <div className="flex flex-wrap gap-x-3 text-ink-soft">
          <code className="font-mono" aria-label={`${t.start} ${start}`}>
            {start}…
          </code>
          <span className="min-w-0 truncate">{place}</span>
          <span>{t.permissions[permission]}</span>
          <span>
            {t.lastUsed}: {used}
          </span>
        </div>
      </div>
      <Confirm
        action={t.revoke}
        title={t.revokeTitle(name)}
        body={t.revokeBody}
        onConfirm={() => mutateAsync({ id: token.id })}
      />
    </li>
  )
}
