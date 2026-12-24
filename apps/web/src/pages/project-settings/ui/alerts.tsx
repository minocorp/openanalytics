import { useMutation } from "@tanstack/react-query"
import { type FormEvent, useState } from "react"

import { api, isRefused, type Project } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { Button } from "@openanalytics/ui/components/button"
import { Field } from "@openanalytics/ui/components/field"
import { Input } from "@openanalytics/ui/components/input"

import { useUpdate } from "../model/use-update"
import { en } from "../text/en"
import { ko } from "../text/ko"

export function Alerts({ project }: { project: Project }) {
  const t = useText({ en, ko })
  const [webhook, setWebhook] = useState(project.webhook ?? "")
  const { mutate, isPending, isSuccess, error, reset } = useUpdate()
  const test = useMutation(api.testWebhook.mutationOptions())
  const submit = (event: FormEvent) => {
    event.preventDefault()
    test.reset()
    mutate({ project: project.id, webhook: webhook.trim() || null })
  }
  return (
    <form onSubmit={submit} onChange={reset} className="grid gap-4">
      <Field
        label={t.webhook}
        description={t.webhookAbout}
        error={error ? (isRefused(error) ? t.webhookWrong : t.failed) : undefined}
      >
        <Input
          type="url"
          value={webhook}
          onValueChange={setWebhook}
          placeholder="https://"
          autoComplete="off"
        />
      </Field>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <p role="status" className="min-w-0 wrap-anywhere">
          {test.data
            ? test.data.ok
              ? t.testOk
              : t.testFailed(test.data.answer)
            : isSuccess && t.saved}
        </p>
        {project.webhook && (
          <Button loading={test.isPending} onClick={() => test.mutate({ project: project.id })}>
            {t.test}
          </Button>
        )}
        <Button type="submit" variant="primary" loading={isPending}>
          {t.save}
        </Button>
      </div>
    </form>
  )
}
