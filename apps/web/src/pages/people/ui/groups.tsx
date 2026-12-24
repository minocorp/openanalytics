import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { type FormEvent, useState } from "react"

import { useFilters } from "@/features/filters"
import { api, useMe } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { Confirm } from "@/shared/ui"
import { Button } from "@openanalytics/ui/components/button"
import { Dialog } from "@openanalytics/ui/components/dialog"
import { Field } from "@openanalytics/ui/components/field"
import { Input } from "@openanalytics/ui/components/input"

import { useSelection } from "../model/search"
import { en } from "../text/en"
import { ko } from "../text/ko"

export function Groups({ project }: { project: string }) {
  const t = useText({ en, ko })
  const { canWrite } = useMe()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const { data } = useQuery(api.groups.queryOptions({ input: { project } }))
  const { mutateAsync } = useMutation(
    api.deleteGroup.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries({ queryKey: api.groups.key() }),
    }),
  )
  if (!data?.groups.length) return null
  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title={t.groups}
      trigger={<Button>{t.groups}</Button>}
    >
      <ul className="divide-y pb-3">
        {data.groups.map(({ id, name, selection }) => (
          <li key={id} className="flex items-center justify-between gap-4 py-2">
            <Link
              to="/p/$project/people"
              params={{ project }}
              search={{ ...selection, away: selection.away ?? undefined }}
              onClick={() => setOpen(false)}
              className="min-w-0 truncate rounded-sm font-medium underline-offset-4 focus-pen hover:underline"
            >
              {name}
            </Link>
            {canWrite && (
              <Confirm
                action={t.delete}
                title={t.deleteTitle(name)}
                body={t.deleteBody}
                onConfirm={() => mutateAsync({ project, group: id })}
              />
            )}
          </li>
        ))}
      </ul>
    </Dialog>
  )
}

export function SaveGroup({ project }: { project: string }) {
  const t = useText({ en, ko })
  const [open, setOpen] = useState(false)
  const { group } = useFilters().filters
  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title={t.save}
      description={group ? t.nested : t.saveAbout}
      trigger={<Button>{t.save}</Button>}
    >
      {!group && <SaveForm project={project} onSaved={() => setOpen(false)} />}
    </Dialog>
  )
}

function SaveForm({ project, onSaved }: { project: string; onSaved: () => void }) {
  const t = useText({ en, ko })
  const queryClient = useQueryClient()
  const { period, filters } = useFilters()
  const { chosen } = useSelection()
  const [name, setName] = useState("")
  const { mutate, isPending, isError } = useMutation(
    api.saveGroup.mutationOptions({
      onSuccess: () => {
        onSaved()
        return queryClient.invalidateQueries({ queryKey: api.groups.key() })
      },
    }),
  )
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const { group: _, ...rest } = filters
    mutate({ project, name, selection: { ...chosen, period, filters: rest } })
  }
  return (
    <form onSubmit={submit} className="grid gap-4 pb-3">
      <Field label={t.name} error={isError ? t.failed : undefined}>
        <Input value={name} onValueChange={setName} required maxLength={100} autoFocus />
      </Field>
      <Button type="submit" variant="primary" loading={isPending} className="justify-self-end">
        {t.saveGroup}
      </Button>
    </form>
  )
}
