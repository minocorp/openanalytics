import { type FormEvent, useState } from "react"

import { isRefused, keepings, type Project } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { hostOf } from "@/shared/lib"
import { TimeZoneField } from "@/shared/ui"
import { Button } from "@openanalytics/ui/components/button"
import { Field } from "@openanalytics/ui/components/field"
import { Input } from "@openanalytics/ui/components/input"
import { Select } from "@openanalytics/ui/components/select"
import { Textarea } from "@openanalytics/ui/components/textarea"

import { useUpdate } from "../model/use-update"
import { en } from "../text/en"
import { ko } from "../text/ko"

const FOREVER = "forever"

const linesOf = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)

export function ProjectForm({ project }: { project: Project }) {
  const t = useText({ en, ko })
  const [name, setName] = useState(project.name)
  const [timeZone, setTimeZone] = useState(project.timeZone)
  const [domains, setDomains] = useState(project.domains.join("\n"))
  const [ignored, setIgnored] = useState(project.ignored.join("\n"))
  const [keepDays, setKeepDays] = useState(String(project.keepDays ?? FOREVER))
  const { mutate, isPending, isSuccess, error, reset } = useUpdate()
  const submit = (event: FormEvent) => {
    event.preventDefault()
    mutate({
      project: project.id,
      name,
      timeZone,
      domains: linesOf(domains).map(hostOf),
      ignored: linesOf(ignored),
      keepDays: keepings.find((days) => String(days) === keepDays) ?? null,
    })
  }
  return (
    <form onSubmit={submit} onChange={reset} className="grid gap-4">
      <Field label={t.name}>
        <Input value={name} onValueChange={setName} required maxLength={100} />
      </Field>
      <TimeZoneField value={timeZone} onValueChange={setTimeZone} />
      <Field label={t.domains} description={t.domainsAbout}>
        <Textarea
          value={domains}
          onChange={({ target }) => setDomains(target.value)}
          placeholder="example.com"
          autoCapitalize="none"
          spellCheck={false}
        />
      </Field>
      <Field label={t.ignored} description={t.ignoredAbout}>
        <Textarea
          value={ignored}
          onChange={({ target }) => setIgnored(target.value)}
          autoCapitalize="none"
          spellCheck={false}
        />
      </Field>
      <Field label={t.keep} description={t.keepAbout}>
        <Select
          options={{
            [FOREVER]: t.forever,
            ...Object.fromEntries(keepings.map((days) => [String(days), t.keepings[days]])),
          }}
          value={keepDays}
          onValueChange={setKeepDays}
          className="w-full"
        />
      </Field>
      <div className="flex flex-wrap items-center justify-end gap-3">
        {error && (
          <p role="alert" className="text-bad">
            {isRefused(error) ? t.wrong : t.failed}
          </p>
        )}
        {isSuccess && <p role="status">{t.saved}</p>}
        <Button type="submit" variant="primary" loading={isPending}>
          {t.save}
        </Button>
      </div>
    </form>
  )
}
