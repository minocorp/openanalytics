import { useMutation, useQuery } from "@tanstack/react-query"
import { type FormEvent, type ReactNode, useState } from "react"

import { api, auth, orThrow } from "@/shared/api"
import { useText } from "@/shared/i18n"
import { Failed } from "@/shared/ui"
import { Button } from "@openanalytics/ui/components/button"
import { Field } from "@openanalytics/ui/components/field"
import { Input } from "@openanalytics/ui/components/input"
import { Logo } from "@openanalytics/ui/components/logo"

import { en } from "../text/en"
import { ko } from "../text/ko"

export type LoginSearch = { invite?: string; to?: string }

export const parseLogin = ({ invite, to }: Record<string, unknown>): LoginSearch => ({
  ...(typeof invite === "string" && { invite }),
  ...(typeof to === "string" && /^\/(?![/\\])/.test(to) && { to }),
})

export function LoginPage({ invite, to = "/" }: LoginSearch) {
  const { data, isError, refetch } = useQuery(api.setup.queryOptions())
  const enter = () => location.replace(to)
  return (
    <main className="grid min-h-dvh place-items-center bg-desk p-4">
      <div className="w-full max-w-sm rounded-lg border bg-paper p-6">
        <div className="mb-6">
          <Logo />
        </div>
        {isError ? (
          <Failed onRetry={refetch} />
        ) : !data ? null : invite ? (
          <CreateAccount code={invite} isFirst={data.needed} onDone={enter} />
        ) : data.needed ? (
          <NeedsLink />
        ) : (
          <SignIn onDone={enter} />
        )}
      </div>
    </main>
  )
}

function Heading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mb-4">
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      <p className="text-ink-soft">{children}</p>
    </div>
  )
}

function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="text-bad">
      {children}
    </p>
  )
}

function NeedsLink() {
  const t = useText({ en, ko })
  return <Heading title={t.needsLink}>{t.needsLinkBody}</Heading>
}

function SignIn({ onDone }: { onDone: () => void }) {
  const t = useText({ en, ko })
  const { mutate, isPending, isError } = useMutation({
    mutationFn: () => orThrow(auth.signIn.passkey()),
    onSuccess: onDone,
  })
  return (
    <>
      <Heading title={t.signIn}>{t.signInBody}</Heading>
      <div className="grid gap-3">
        <Button
          variant="primary"
          size="lg"
          loading={isPending}
          disabled={!isSecureContext}
          onClick={() => mutate()}
        >
          {t.signInButton}
        </Button>
        {!isSecureContext && <Problem>{t.insecure}</Problem>}
        {isError && <Problem>{t.signInFailed}</Problem>}
      </div>
    </>
  )
}

function CreateAccount({
  code,
  isFirst,
  onDone,
}: {
  code: string
  isFirst: boolean
  onDone: () => void
}) {
  const t = useText({ en, ko })
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const { mutate, isPending, isError } = useMutation({
    mutationFn: () =>
      orThrow(
        auth.passkey.addPasskey({
          name: "OpenAnalytics",
          context: JSON.stringify({ code, name, email }),
          createSession: true,
        }),
      ),
    onSuccess: onDone,
  })
  const submit = (event: FormEvent) => {
    event.preventDefault()
    mutate()
  }
  return (
    <>
      <Heading title={isFirst ? t.createFirst : t.create}>{t.createBody}</Heading>
      <form onSubmit={submit} className="grid gap-4">
        <Field label={t.name}>
          <Input
            value={name}
            onValueChange={setName}
            required
            maxLength={100}
            autoComplete="name"
          />
        </Field>
        <Field label={t.email} description={t.emailBody}>
          <Input
            type="email"
            value={email}
            onValueChange={setEmail}
            required
            autoComplete="email"
          />
        </Field>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={isPending}
          disabled={!isSecureContext}
        >
          {t.createButton}
        </Button>
        {!isSecureContext && <Problem>{t.insecure}</Problem>}
        {isError && <Problem>{isFirst ? t.createFirstFailed : t.createFailed}</Problem>}
      </form>
    </>
  )
}
