import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { type FormEvent, useState } from "react"

import { api, type EventType, type Project, useMe } from "@/shared/api"
import { useText, useTime } from "@/shared/i18n"
import { Failed, Loading } from "@/shared/ui"
import { Badge } from "@openanalytics/ui/components/badge"
import { Button } from "@openanalytics/ui/components/button"
import { Dialog } from "@openanalytics/ui/components/dialog"
import { Empty } from "@openanalytics/ui/components/empty"
import { Field } from "@openanalytics/ui/components/field"
import { Textarea } from "@openanalytics/ui/components/textarea"
import { useLocale } from "@openanalytics/ui/hooks/use-locale"

import { en } from "../text/en"
import { ko } from "../text/ko"

export function Names({ project, onOpen }: { project: Project; onOpen: (action: string) => void }) {
  const t = useText({ en, ko })
  const { format } = useLocale()
  const { moment } = useTime(project.timeZone)
  const { canWrite } = useMe()
  const { data, isError, refetch } = useQuery(
    api.describe.queryOptions({ input: { project: project.id } }),
  )
  if (!data && isError) return <Failed onRetry={refetch} />
  if (!data) return <Loading />
  if (!data.events.length) return <Empty title={t.none} />
  return (
    <ul className="divide-y">
      {data.events.map((event) => {
        const { name, description, automatic, times, lastAt, properties } = event
        const meaning = t.meanings[name] ?? description
        return (
          <li key={name} className="grid gap-1 px-4 py-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <button
                type="button"
                onClick={() => onOpen(name)}
                className="rounded-sm font-mono font-medium wrap-anywhere underline-offset-4 focus-pen hover:underline"
              >
                {name}
              </button>
              {automatic && <Badge>{t.automatic}</Badge>}
              {canWrite && !automatic && <Describe project={project.id} event={event} />}
              <dl className="flex flex-wrap gap-x-4 text-ink-soft sm:ml-auto">
                <div className="flex gap-1.5">
                  <dt>{t.times}</dt>
                  <dd className="text-ink">{format(times)}</dd>
                </div>
                <div className="flex gap-1.5">
                  <dt>{t.last}</dt>
                  <dd className="text-ink">{lastAt ? moment(lastAt) : t.never}</dd>
                </div>
              </dl>
            </div>
            <p className={meaning ? "wrap-anywhere" : "text-ink-soft"}>{meaning || t.noMeaning}</p>
            {properties.length > 0 && (
              <ul
                aria-label={t.properties}
                className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft"
              >
                {properties.map(({ name, example }) => (
                  <li key={name} className="flex max-w-full gap-1.5">
                    <code className="font-mono text-ink">{name}</code>
                    <span className="max-w-60 truncate">{t.example(example)}</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function Describe({ project, event }: { project: string; event: EventType }) {
  const t = useText({ en, ko })
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [description, setDescription] = useState(event.description)
  const { mutate, isPending, isError } = useMutation(
    api.describeEvent.mutationOptions({
      onSuccess: () => {
        setOpen(false)
        return queryClient.invalidateQueries({ queryKey: api.describe.key() })
      },
    }),
  )
  const submit = (submitted: FormEvent) => {
    submitted.preventDefault()
    mutate({ project, event: event.name, description })
  }
  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title={t.describeTitle(event.name)}
      description={t.describeBody}
      trigger={<Button size="sm">{t.describe}</Button>}
    >
      <form onSubmit={submit} className="grid gap-4 pb-3">
        <Field label={t.meaning} error={isError ? t.failed : undefined}>
          <Textarea
            value={description}
            onChange={({ target }) => setDescription(target.value)}
            maxLength={500}
            autoFocus
          />
        </Field>
        <Button type="submit" variant="primary" loading={isPending} className="justify-self-end">
          {t.save}
        </Button>
      </form>
    </Dialog>
  )
}
