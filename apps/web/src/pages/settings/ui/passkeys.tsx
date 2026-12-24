import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { PlusIcon } from "lucide-react"

import { auth, orThrow } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { Confirm, Failed } from "@/shared/ui"
import { Button } from "@openanalytics/ui/components/button"
import { Skeleton } from "@openanalytics/ui/components/skeleton"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

import { en } from "../text/en"
import { ko } from "../text/ko"
import { Section } from "./section"

const queryKey = ["passkeys"]

export function Passkeys() {
  const t = useText({ en, ko })
  const { locale } = useLocale()
  const queryClient = useQueryClient()
  const { data, isError, refetch } = useQuery({
    queryKey,
    queryFn: () => orThrow(auth.passkey.listUserPasskeys()),
  })
  const onSuccess = () => queryClient.invalidateQueries({ queryKey })
  const add = useMutation({
    mutationFn: () => orThrow(auth.passkey.addPasskey({ name: "OpenAnalytics" })),
    onSuccess,
  })
  const remove = useMutation({
    mutationFn: (id: string) => orThrow(auth.passkey.deletePasskey({ id })),
    onSuccess,
  })
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" })
  return (
    <Section
      title={t.passkeys}
      about={t.passkeysBody}
      action={
        <Button size="sm" loading={add.isPending} onClick={() => add.mutate()}>
          <PlusIcon />
          {t.addPasskey}
        </Button>
      }
    >
      {add.isError && (
        <p role="alert" className="border-b px-4 py-2.5 text-bad">
          {t.passkeyFailed}
        </p>
      )}
      {!data && isError ? (
        <Failed onRetry={refetch} />
      ) : !data ? (
        <Skeleton className="m-4 h-10" />
      ) : (
        <ul className="divide-y">
          {data.map(({ id, createdAt }) => (
            <li key={id} className="flex items-center justify-between gap-4 px-4 py-2.5">
              {t.addedOn(date.format(new Date(createdAt)))}
              <Confirm
                action={t.remove}
                title={t.removeTitle}
                body={t.removeBody}
                disabled={data.length === 1}
                onConfirm={() => remove.mutateAsync(id)}
              />
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}
