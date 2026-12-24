import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { PlusIcon } from "lucide-react"
import { type FormEvent, useState } from "react"

import { api, useMe } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { Button } from "@openanalytics/ui/components/button"
import { CopyField } from "@openanalytics/ui/components/copy-button"
import { Dialog } from "@openanalytics/ui/components/dialog"
import { Field } from "@openanalytics/ui/components/field"
import { Input } from "@openanalytics/ui/components/input"
import { Select } from "@openanalytics/ui/components/select"

import { en } from "../text/en"
import { ko } from "../text/ko"

const EVERY = "*"

const mcpSettings = (token: string) =>
  JSON.stringify(
    {
      mcpServers: {
        openanalytics: {
          type: "http",
          url: `${location.origin}/mcp`,
          headers: { Authorization: `Bearer ${token}` },
        },
      },
    },
    null,
    2,
  )

export function CreateToken() {
  const t = useText({ en, ko })
  const [open, setOpen] = useState(false)
  const [token, setToken] = useState<string | null>(null)
  const change = (next: boolean) => {
    setOpen(next)
    if (next) setToken(null)
  }
  return (
    <Dialog
      open={open}
      onOpenChange={change}
      title={token ? t.created : t.createToken}
      description={token ? t.createdBody : undefined}
      trigger={
        <Button size="sm">
          <PlusIcon />
          {t.createToken}
        </Button>
      }
    >
      {token ? <Created token={token} /> : <Form onCreated={setToken} />}
    </Dialog>
  )
}

function Created({ token }: { token: string }) {
  const t = useText({ en, ko })
  return (
    <div className="grid gap-4 pb-3">
      <section className="grid gap-1">
        <h3 className="font-medium">{t.token}</h3>
        <CopyField text={token} />
      </section>
      <section className="grid gap-1">
        <h3 className="font-medium">{t.mcp}</h3>
        <CopyField text={mcpSettings(token)} />
      </section>
    </div>
  )
}

function Form({ onCreated }: { onCreated: (token: string) => void }) {
  const t = useText({ en, ko })
  const queryClient = useQueryClient()
  const projects = useQuery(api.projects.queryOptions()).data?.projects ?? []
  const [name, setName] = useState("")
  const [project, setProject] = useState(EVERY)
  const [permission, setPermission] = useState<"read" | "write">("read")
  const { canWrite } = useMe()
  const { mutate, isPending, isError } = useMutation(
    api.createToken.mutationOptions({
      onSuccess: ({ token }) => {
        onCreated(token)
        return queryClient.invalidateQueries({ queryKey: api.tokens.key() })
      },
    }),
  )
  const submit = (event: FormEvent) => {
    event.preventDefault()
    mutate({ name, permission, project: project === EVERY ? null : project })
  }
  return (
    <form onSubmit={submit} className="grid gap-4 pb-3">
      <Field label={t.name} error={isError ? t.failed : undefined}>
        <Input
          value={name}
          onValueChange={setName}
          placeholder={t.namePlaceholder}
          required
          maxLength={32}
          autoFocus
        />
      </Field>
      <Field label={t.project}>
        <Select
          className="w-full"
          options={{
            [EVERY]: t.everyProject,
            ...Object.fromEntries(projects.map(({ id, name }) => [id, name])),
          }}
          value={project}
          onValueChange={setProject}
        />
      </Field>
      {canWrite && (
        <Field label={t.permission}>
          <Select
            className="w-full"
            options={t.permissions}
            value={permission}
            onValueChange={setPermission}
          />
        </Field>
      )}
      <Button type="submit" variant="primary" loading={isPending} className="justify-self-end">
        {t.create}
      </Button>
    </form>
  )
}
