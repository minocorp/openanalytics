import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { api, useMe } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { Confirm, Failed, Loading } from "@/shared/ui"
import { Select } from "@openanalytics/ui/components/select"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

import { en } from "../text/en"
import { ko } from "../text/ko"
import { Invite } from "./invite"
import { Section } from "./section"

export function Team() {
  const t = useText({ en, ko })
  const { locale } = useLocale()
  const me = useMe()
  const queryClient = useQueryClient()
  const { data, isError, refetch } = useQuery(api.members.queryOptions())
  const onSuccess = () =>
    Promise.all(
      [api.members, api.me].map((read) => queryClient.invalidateQueries({ queryKey: read.key() })),
    )
  const update = useMutation(api.updateMember.mutationOptions({ onSuccess }))
  const remove = useMutation(api.removeMember.mutationOptions({ onSuccess }))
  const cancel = useMutation(api.cancelInvitation.mutationOptions({ onSuccess }))
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" })
  return (
    <Section title={t.team} about={t.teamBody} action={<Invite />}>
      {(update.isError || remove.isError) && (
        <p role="alert" className="border-b px-4 py-2.5 text-bad">
          {t.teamFailed}
        </p>
      )}
      {!data && isError ? (
        <Failed onRetry={refetch} />
      ) : !data ? (
        <Loading />
      ) : (
        <ul className="divide-y">
          {data.members.map(({ id, name, email, role }) => (
            <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
              <div className="min-w-0 flex-1 basis-40">
                <div className="truncate font-medium">
                  {name}
                  {id === me.id && <span className="font-normal text-ink-soft"> ({t.you})</span>}
                </div>
                <div className="truncate text-ink-soft">{email}</div>
              </div>
              <Select
                label={`${t.role}, ${name}`}
                options={t.roles}
                value={role}
                disabled={update.isPending}
                onValueChange={(next) => update.mutate({ id, role: next })}
              />
              <Confirm
                action={t.remove}
                title={t.removeMember(name)}
                body={t.removeMemberBody}
                disabled={id === me.id}
                onConfirm={() => remove.mutateAsync({ id })}
              />
            </li>
          ))}
          {data.invitations.map(({ id, role, expiresAt }) => (
            <li key={id} className="flex items-center gap-4 px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <div>{t.invited(t.roles[role])}</div>
                <div className="text-ink-soft">{t.expires(date.format(new Date(expiresAt)))}</div>
              </div>
              <Confirm
                action={t.cancelInvitation}
                title={t.cancelTitle}
                body={t.cancelBody}
                onConfirm={() => cancel.mutateAsync({ id })}
              />
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}
