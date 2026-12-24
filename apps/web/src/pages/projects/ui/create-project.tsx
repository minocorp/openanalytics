import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { PlusIcon } from "lucide-react"
import { type FormEvent, useState } from "react"

import { api, isRefused } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { hostOf } from "@/shared/lib"
import { TimeZoneField } from "@/shared/ui"
import { Button } from "@openanalytics/ui/components/button"
import { Dialog } from "@openanalytics/ui/components/dialog"
import { Field } from "@openanalytics/ui/components/field"
import { Input } from "@openanalytics/ui/components/input"

import { en } from "../text/en"
import { ko } from "../text/ko"

export function CreateProject() {
  const t = useText({ en, ko })
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [name, setName] = useState("")
  const [site, setSite] = useState("")
  const [timeZone, setTimeZone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone)
  const { mutate, isPending, error } = useMutation(
    api.createProject.mutationOptions({
      onSuccess: async (project) => {
        await queryClient.invalidateQueries({ queryKey: api.projects.key() })
        await navigate({ to: "/p/$project", params: { project: project.id } })
      },
    }),
  )
  const submit = (event: FormEvent) => {
    event.preventDefault()
    mutate({ name, timeZone, domains: site.trim() ? [hostOf(site.trim())] : [] })
  }
  return (
    <Dialog
      title={t.create}
      trigger={
        <Button variant="primary">
          <PlusIcon />
          {t.create}
        </Button>
      }
    >
      <form onSubmit={submit} className="grid gap-4 pb-3">
        <Field label={t.name}>
          <Input value={name} onValueChange={setName} required maxLength={100} autoFocus />
        </Field>
        <Field
          label={t.site}
          description={t.siteAbout}
          error={error ? (isRefused(error) ? t.siteWrong : t.failed) : undefined}
        >
          <Input
            value={site}
            onValueChange={setSite}
            placeholder="example.com"
            inputMode="url"
            autoCapitalize="none"
          />
        </Field>
        <TimeZoneField value={timeZone} onValueChange={setTimeZone} />
        <Button type="submit" variant="primary" loading={isPending} className="justify-self-end">
          {t.submit}
        </Button>
      </form>
    </Dialog>
  )
}
